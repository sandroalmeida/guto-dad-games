export const CARS = [
  {
    id: "truck",
    name: "Pickup truck",
    detail: "All-rounder",
    color: "#e5552e",
    number: "04",
    speed: 16,
    accel: 9.3,
    mass: 5,
    length: 2.08,
    width: 0.98,
    wheel: 0.265,
    grip: 6.4,
    speedRank: 3,
    weightRank: 2,
  },
  {
    id: "monster",
    name: "Monster truck",
    detail: "Big-wheel bruiser",
    color: "#208b7d",
    number: "86",
    speed: 15.7,
    accel: 9,
    mass: 7.5,
    length: 2.08,
    width: 1.18,
    wheel: 0.4,
    grip: 4.9,
    speedRank: 3,
    weightRank: 4,
  },
  {
    id: "bus",
    name: "Bus",
    detail: "Heavy hitter",
    color: "#f2ae30",
    number: "12",
    speed: 13.5,
    accel: 8.2,
    mass: 10,
    length: 2.85,
    width: 1.08,
    wheel: 0.27,
    grip: 4.4,
    speedRank: 2,
    weightRank: 5,
  },
  {
    id: "sport",
    name: "Sports car",
    detail: "Pocket rocket",
    color: "#3689ba",
    number: "07",
    speed: 21,
    accel: 16,
    mass: 3,
    length: 1.83,
    width: 0.91,
    wheel: 0.21,
    grip: 7.8,
    speedRank: 5,
    weightRank: 1,
  },
];
export const RAMPS = [
  {
    name: "Straight wedge",
    detail: "Low, direct launch",
    height: 0.84,
    power: 1,
  },
  { name: "Curved ramp", detail: "Balanced launch", height: 1.04, power: 1.45 },
  {
    name: "High kicker",
    detail: "High, steep launch",
    height: 1.62,
    power: 2.1,
  },
];
export const WALLS = [
  { name: "Classic wall", rows: [4, 4, 4, 4] },
  { name: "Pyramid", rows: [4, 3, 2, 1] },
  { name: "Valley", columns: [4, 3, 2, 1, 2, 3, 4] },
  { name: "Tall tower", rows: [3, 3, 3, 3, 3, 3] },
  { name: "Upside-down pyramid", rows: [1, 2, 3, 4] },
  { name: "Diamond", rows: [1, 2, 3, 4, 3, 2, 1] },
];
export const START = -14.3,
  FAR_EDGE = 3.3,
  TARGET = 6.8,
  HALF_WIDTH = 4.65,
  G = 16;
export const BLOCK = { x: 0.63, y: 0.61, z: 0.98 };
export function wallBlocks(index) {
  const wall = WALLS[index],
    list = [];
  const add = (row, column, count) =>
    list.push({
      x: TARGET,
      y: (row + 0.5) * BLOCK.y + 0.003,
      z: (column - (count - 1) / 2) * (BLOCK.z + 0.009),
      row,
      column,
    });
  if (wall.rows)
    wall.rows.forEach((count, row) => {
      for (let c = 0; c < count; c++) add(row, c, count);
    });
  else
    wall.columns.forEach((height, c) => {
      for (let row = 0; row < height; row++) add(row, c, wall.columns.length);
    });
  return list;
}
export function rampAt(x, ramp) {
  const u = Math.min(1, Math.max(0, (x + 4) / 4));
  return {
    height: ramp.height * u ** ramp.power,
    slope: u === 0 ? 0 : (ramp.height * ramp.power * u ** (ramp.power - 1)) / 4,
  };
}
export const DRIVERS = [
  { name: "Guto", age: 8, color: "#e85a32", initial: "G" },
  { name: "Nanda", age: 6, color: "#217f83", initial: "N" },
];
