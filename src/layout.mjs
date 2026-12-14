export const side = 5.2
export function tile(i) {
  const n = i % 10,
    k = Math.floor(i / 10),
    a = n ? 5 - n : side
  const [x, z] = [
    [a, side],
    [-side, a],
    [-a, -side],
    [side, -a],
  ][k]
  return { x, z, angle: (-k * Math.PI) / 2, width: n ? 1 : 1.4 }
}
export function seat(i, rank, count, jail = false) {
  const { x, z, angle } = tile(i)
  const cols = Math.min(count, 3),
    rows = Math.ceil(count / cols)
  const u = ((rank % cols) - (cols - 1) / 2) * 0.29
  const v =
    (Math.floor(rank / cols) - (rows - 1) / 2) * 0.255 + (i === 10 ? (jail ? -0.32 : 0.34) : 0.15)
  return [x + u * Math.cos(angle) + v * Math.sin(angle), z - u * Math.sin(angle) + v * Math.cos(angle)]
}
// BoxGeometry face order +X -X +Y -Y +Z -Z.
export const faces = [3, 4, 1, 6, 2, 5]
export const rotations = [null, [0, 0], [-1, 0], [0, 1], [0, -1], [1, 0], [2, 0]]
export function route(start, steps) {
  return Array.from({ length: Math.abs(steps) + 1 }, (_, k) => (start + Math.sign(steps) * k + 40) % 40)
}
