//! ImagiPlace. Single-owner scratch arena. All offsets below are elements, never JS pointers.
//! No heap allocations or callbacks during a batch. The authoritative palette/grid
//! stays in the host. The same ABI can be instantiated once per offline worker.
const B: usize = 65536;
const EXT: usize = 18;
const SIDE: usize = 16;
const IN: usize = 0;
const SECOND: usize = B;
const OUT: usize = B * 2;
const FLAGS: usize = B * 3;
const CAP: usize = B * 5;
#[repr(align(8))]
struct Arena([u32; CAP]);
static mut ARENA: Arena = Arena([0; CAP]);
#[no_mangle]
pub extern "C" fn memory_start() -> *mut u32 {
    std::ptr::addr_of_mut!(ARENA).cast()
}
fn work() -> &'static mut [u32; CAP] {
    unsafe { &mut *std::ptr::addr_of_mut!(ARENA.0) }
}
#[no_mangle]
pub extern "C" fn abi() -> u32 {
    100
}
#[no_mangle]
pub extern "C" fn tally(n: usize) -> usize {
    let a = work();
    let n = n.min(B);
    for i in 0..n {
        let id = (a[i] & 65535) as usize;
        a[OUT + id] += 1;
    }
    n
}
// Compares local IDs using two palettes mapped to common canonical IDs.
#[no_mangle]
pub extern "C" fn compare(n: usize) -> usize {
    let a = work();
    let mut count = 0;
    for i in 0..n.min(B) {
        if a[FLAGS + (a[i] & 65535) as usize] != a[FLAGS + B + (a[SECOND + i] & 65535) as usize] {
            a[OUT + count] = i as u32;
            count += 1;
        }
    }
    count
}
#[no_mangle]
pub extern "C" fn support(n: usize) -> u32 {
    let a = work();
    let mut yes = 0;
    for i in 0..n.min(B) {
        let v = a[FLAGS + (a[i] & 65535) as usize] != 0;
        let s = v && a[FLAGS + (a[SECOND + i] & 65535) as usize] != 0;
        a[OUT + i] = if s { 2 } else { v as u32 };
        yes += s as u32;
    }
    yes
}
// Bounded transaction / undo batch. Input contains indices, SECOND requested state.
// The host captures old/new IDs, validates permissions and supplies grid length.
#[no_mangle]
pub extern "C" fn check_delta(n: usize, cells: u32, palette: u32) -> usize {
    let a = work();
    if n > B {
        return B + 1;
    }
    for i in 0..n {
        if a[i] >= cells || a[SECOND + i] >= palette {
            return i + 1;
        }
    }
    0
}
#[no_mangle]
pub extern "C" fn volume(w: u32, h: u32, d: u32, limit: u32) -> u32 {
    w.checked_mul(h)
        .and_then(|v| v.checked_mul(d))
        .filter(|&v| v <= limit)
        .unwrap_or(0)
}
#[no_mangle]
pub extern "C" fn transform(n: usize, w: i32, d: i32, turn: u32, flip: u32) {
    let a = work();
    for i in 0..n.min(B) {
        let mut x = a[i] as i32;
        let mut z = a[SECOND + i] as i32;
        if flip == 1 {
            x = w - 1 - x
        }
        if flip == 2 {
            z = d - 1 - z
        }
        let (x, z) = match turn % 4 {
            1 => (d - 1 - z, x),
            2 => (w - 1 - x, d - 1 - z),
            3 => (z, w - 1 - x),
            _ => (x, z),
        };
        a[i] = x as u32;
        a[SECOND + i] = z as u32;
    }
}
#[no_mangle]
pub extern "C" fn shape(
    kind: u32,
    w: i32,
    h: i32,
    d: i32,
    thick: f64,
    hollow: u32,
    offset: u32,
) -> usize {
    if w <= 0 || h <= 0 || d <= 0 || volume(w as u32, h as u32, d as u32, 1_000_000) == 0 {
        return 0;
    }
    let inside = |x: i32, y: i32, z: i32| {
        if x < 0 || x >= w || y < 0 || y >= h || z < 0 || z >= d {
            return false;
        }
        let a = (2 * x + 1 - w) as f64 / w as f64;
        let b = (2 * y + 1 - h) as f64 / h as f64;
        let c = (2 * z + 1 - d) as f64 / d as f64;
        let f = y as f64 / h as f64;
        match kind {
            1 | 3 => a * a + c * c <= 1.,
            2 => {
                a * a + c * c <= 1.
                    && (a * a + c * c).sqrt() >= (1. - 2. * thick / w.min(d) as f64).max(0.)
            }
            4 => a * a + b * b + c * c <= 1.,
            5 => a * a + f * f + c * c <= 1.,
            6 => a.abs().max(c.abs()) <= 1. - f,
            7 => {
                if 2 * y < h {
                    a.abs() > 0.65
                } else {
                    let t = (2 * y - h) as f64 / h as f64;
                    let r = a * a + t * t;
                    (0.45..=1.).contains(&r)
                }
            }
            _ => true,
        }
    };
    let a = work();
    let mut count = 0;
    for i in offset as i32..(w * h * d).min((offset as i32).saturating_add(B as i32)) {
        let (x, y, z) = (i % w, i / (w * d), i / w % d);
        if inside(x, y, z)
            && (hollow == 0
                || !inside(x - 1, y, z)
                || !inside(x + 1, y, z)
                || !inside(x, y - 1, z)
                || !inside(x, y + 1, z)
                || !inside(x, y, z - 1)
                || !inside(x, y, z + 1))
        {
            a[OUT + count] = i as u32;
            count += 1;
        }
    }
    count
}
// Voxel index in an 18^3 copy of a sector, including a one-cell halo.
fn at(x: usize, y: usize, z: usize) -> usize {
    x + 1 + EXT * (z + 1 + EXT * (y + 1))
}
// Input flags: 1 drawable, 2 occludes, 4 ordinary cube with full-tile UV.
// Per-cell override at SECOND disables merging at selections and overlays.
// Output: list of (local x,y,z, direction, width-1,height-1) packed in one word.
#[no_mangle]
pub extern "C" fn mesh() -> usize {
    let a = work();
    let mut count = 0;
    let mut visible = 0;
    let mut partial = 0;
    let mut faces = [[0u16; 4096]; 6];
    for y in 0..SIDE {
        for z in 0..SIDE {
            for x in 0..SIDE {
                let i = at(x, y, z);
                let id = (a[IN + i] & 65535) as usize;
                let flags = a[FLAGS + id];
                if flags & 1 == 0 {
                    continue;
                }
                visible += 1;
                if flags & 4 == 0 || a[SECOND + i] != 0 {
                    partial += 1;
                    continue;
                }
                for (f, j) in [i - 1, i + 1, i - 324, i + 324, i - 18, i + 18]
                    .into_iter()
                    .enumerate()
                {
                    if a[FLAGS + (a[j] & 65535) as usize] & 2 != 0 {
                        continue;
                    }
                    let (s, u, v) = match f / 2 {
                        0 => (x, z, y),
                        1 => (y, x, z),
                        _ => (z, x, y),
                    };
                    faces[f][s * 256 + v * 16 + u] = id as u16;
                }
            }
        }
    }
    a[SECOND + 6000] = visible;
    a[SECOND + 6001] = partial;
    for (f, face) in faces.iter_mut().enumerate() {
        for s in 0..SIDE {
            for v in 0..SIDE {
                for u in 0..SIDE {
                    let i = s * 256 + v * 16 + u;
                    let id = face[i];
                    if id == 0 {
                        continue;
                    }
                    let mut w = 1;
                    while u + w < 16 && face[i + w] == id {
                        w += 1
                    }
                    let mut h = 1;
                    while v + h < 16 && (0..w).all(|k| face[i + h * 16 + k] == id) {
                        h += 1
                    }
                    for j in 0..h {
                        face[i + j * 16..i + j * 16 + w].fill(0);
                    }
                    let (x, y, z) = match f / 2 {
                        0 => (s, v, u),
                        1 => (u, s, v),
                        _ => (u, v, s),
                    };
                    a[OUT + count] =
                        (x | (y << 4) | (z << 8) | (f << 12) | ((w - 1) << 16) | ((h - 1) << 20))
                            as u32;
                    count += 1;
                }
            }
        }
    }
    count
}

// A rectangular selection can span a multi-million-cell world. Never allocate a
// coordinate object per cell. Values outside the box are left unchanged.
#[no_mangle]
pub extern "C" fn region(
    n: usize,
    offset: u32,
    w: u32,
    d: u32,
    x0: u32,
    z0: u32,
    x1: u32,
    z1: u32,
    write: u32,
) -> u32 {
    if w == 0 || d == 0 || n > B || offset > 32_000_000 {
        return 0;
    }
    let a = work();
    let mut count = 0;
    for i in 0..n {
        let t = i as u32 + offset;
        let (x, z) = (t % w, t / w % d);
        if x >= x0 && x <= x1 && z >= z0 && z <= z1 {
            if write <= 65535 {
                if a[i] != write {
                    count += 1
                }
                a[i] = write;
            } else if a[FLAGS + (a[i] & 65535) as usize] != 0 {
                count += 1
            }
        }
    }
    count
}
// Compile a dense, contiguous run of a design into the next stage of the
// transaction. No writes to the live project. Statistics precede replacement.
#[no_mangle]
pub extern "C" fn paint(n: usize, id: u32) -> u32 {
    if id > 65535 || n > B {
        return 0;
    }
    let a = work();
    let mut same = 0;
    let mut overlap = 0;
    for i in 0..n {
        if a[i] == id {
            same += 1
        } else if a[i] != 0 {
            overlap += 1
        }
        a[i] = id;
    }
    a[OUT] = overlap;
    same
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn engine_batches() {
        work()[FLAGS + 1] = 1;
        assert_eq!(region(18, 0, 3, 3, 1, 1, 2, 2, 1), 8);
        assert_eq!(region(18, 0, 3, 3, 1, 1, 2, 2, 65536), 8);
        assert_eq!(paint(18, 1), 8);
        assert_eq!(paint(18, 0), 0);
        assert_eq!(work()[OUT], 18);
        assert_eq!(volume(100, 100, 100, 1_000_000), 1_000_000);
        assert_eq!(volume(u32::MAX, 2, 3, 32_000_000), 0);
        assert_eq!(shape(1, 5, 1, 5, 1., 0, 0), 21);
        assert_eq!(shape(0, 3, 3, 3, 1., 1, 0), 26);
        let a = work();
        a.fill(0);
        a[FLAGS + 1] = 7;
        for y in 0..16 {
            for z in 0..16 {
                for x in 0..16 {
                    a[at(x, y, z)] = 1;
                }
            }
        }
        assert_eq!(mesh(), 6);
        assert_eq!(work()[SECOND + 6000], 4096);
        for y in 0..16 {
            for z in 0..16 {
                work()[at(16, y, z)] = 1;
            }
        }
        assert_eq!(mesh(), 5);
        let a = work();
        a.fill(0);
        a[0] = 1;
        a[1] = 1;
        a[SECOND] = 2;
        a[FLAGS + 1] = 1;
        a[FLAGS + 2] = 1;
        assert_eq!(support(2), 1);
        assert_eq!(work()[OUT + 1], 1);
        work()[OUT + 1] = 0;
        tally(2);
        assert_eq!(work()[OUT + 1], 2);
        work()[FLAGS + B + 2] = 1;
        assert_eq!(compare(2), 1);
        assert_eq!(work()[OUT], 1);
        assert_eq!(check_delta(2, 4, 2), 1);
        assert_eq!(check_delta(2, 4, 3), 0);
        for _ in 0..4 {
            transform(1, 4, 4, 1, 0)
        }
        assert_eq!((work()[0], work()[SECOND]), (1, 2));
    }
}
