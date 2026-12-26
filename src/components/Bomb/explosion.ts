import { WAVE_SPEED } from "./blast";

/** The flash, the shockwave and the sparks, drawn on one canvas. No smoke: the wreckage is the show. */

interface Spark { x: number; y: number; velocityX: number; velocityY: number; age: number; life: number; width: number }

const between = (low: number, high: number) => low + Math.random() * (high - low);

export function explode(canvas: HTMLCanvasElement, origin: { x: number; y: number }) {
  const context = canvas.getContext("2d")!;
  const width = (canvas.width = window.innerWidth), height = (canvas.height = window.innerHeight);
  const scale = Math.min(1.35, Math.max(0.62, Math.min(width, height) / 800));
  const across = Math.hypot(width, height);

  const sparks: Spark[] = Array.from({ length: 190 }, () => {
    const angle = between(Math.PI * 0.85, Math.PI * 1.75), speed = between(400, 3400) * scale;
    return {
      x: origin.x, y: origin.y, velocityX: Math.cos(angle) * speed, velocityY: Math.sin(angle) * speed,
      age: 0, life: between(0.35, 1.5), width: between(1.5, 4.5),
    };
  });

  let time = 0, before = performance.now(), frame = 0;

  function move(seconds: number) {
    for (const spark of sparks) {
      spark.age += seconds;
      spark.velocityY += 1900 * seconds;
      spark.velocityX *= Math.exp(-0.8 * seconds);
      spark.x += spark.velocityX * seconds;
      spark.y += spark.velocityY * seconds;
      if (spark.y > height - 2 && spark.velocityY > 0) {
        spark.y = height - 2;
        spark.velocityY *= -0.42;
      }
    }
  }

  function draw() {
    context.globalAlpha = 1;
    context.clearRect(0, 0, width, height);

    // Blinding where the bomb was, and gone in a blink
    const glow = Math.exp(-time * 9);
    if (glow > 0.01) {
      const light = context.createRadialGradient(origin.x, origin.y, 0, origin.x, origin.y, across * (0.35 + time * 1.5));
      light.addColorStop(0, "#ffffff");
      light.addColorStop(0.3, "rgb(255 244 205 / 0.95)");
      light.addColorStop(0.6, "rgb(255 190 90 / 0.55)");
      light.addColorStop(1, "rgb(255 130 40 / 0)");
      context.globalAlpha = glow;
      context.fillStyle = light;
      context.fillRect(0, 0, width, height);
    }

    // The wave front passes things as they are thrown
    const reach = time * WAVE_SPEED;
    if (reach < across) {
      const left = 1 - reach / across;
      context.globalAlpha = 0.6 * left;
      context.strokeStyle = "#fff1d6";
      context.lineWidth = 8 + 46 * left;
      context.beginPath();
      context.arc(origin.x, origin.y, reach, 0, Math.PI * 2);
      context.stroke();
    }

    context.lineCap = "round";
    for (const spark of sparks) {
      const left = 1 - spark.age / spark.life;
      if (left <= 0) continue;
      context.globalAlpha = Math.min(1, left * 2);
      context.strokeStyle = left > 0.6 ? "#fff0b0" : left > 0.3 ? "#ffb63d" : "#ff6a22";
      context.lineWidth = spark.width * left * scale + 0.6;
      context.beginPath();
      context.moveTo(spark.x, spark.y);
      context.lineTo(spark.x - spark.velocityX * 0.026, spark.y - spark.velocityY * 0.026);
      context.stroke();
    }
  }

  function tick(now: number) {
    // The first frame can be stamped slightly before the explosion started
    const seconds = Math.min(1 / 30, Math.max(0, now - before) / 1000);
    before = now;
    time += seconds;
    move(seconds);
    draw();
    if (time < 2) frame = requestAnimationFrame(tick);
  }
  draw();
  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame);
}
