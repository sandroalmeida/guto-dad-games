# Knock the Blocks

A local two-player 3D browser game for Guto and Nanda. Build a tabletop stunt course, pick a die-cast toy, then launch across the gap and knock down the wooden blocks. Each driver gets one attempt on a freshly reset copy of the course.

## Play locally

With Node.js 22 or newer, run these commands from this folder.

```sh
npm ci
npm start
```

Open [Knock the Blocks](http://127.0.0.1:4180) in a browser with WebGL 2 graphics enabled. The game serves its fonts and models locally and synthesizes its music and sound effects in the browser.

## Driving

Choose a wall and ramp, use the **Guto** and **Nanda** tabs to pick their vehicles, and select **Start match**. Both drivers can choose the same car.

- Hold **Space** to accelerate. Release it to coast. Holding it during the countdown starts the motor at GO.
- Use **←** and **→** to steer on the tabletop and twist the car after takeoff. A diagonal approach carries sideways across the gap.
- Use **P** or **Esc** to pause. Touch devices also show throttle and steering buttons.
- Toggle **Music** and **Sound** independently in the header.

A block scores once when it tips, drops from its tier, or slides half a block width. The replay uses the recorded car and block positions from that attempt. The higher count wins, and a rematch swaps the starting driver.

## Build and verify

```sh
npm test
npm run build
```

Serve the generated `dist` directory on a static web server for a production build. The physics tests exercise the four cars, three ramps, six walls, missed jumps, steering, late-falling blocks and replay data.
