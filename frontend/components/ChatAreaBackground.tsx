"use client";

import { useEffect, useRef } from 'react';

// This Dot class is a simplified version from your main AnimatedBackground
class Dot {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  canvasWidth: number;
  canvasHeight: number;

  constructor(width: number, height: number) {
    this.canvasWidth = width;
    this.canvasHeight = height;
    this.x = Math.random() * this.canvasWidth;
    this.y = Math.random() * this.canvasHeight;
    this.size = Math.random() * 1.5 + 0.5;
    this.speedX = (Math.random() - 0.5) * 0.4;
    this.speedY = (Math.random() - 0.5) * 0.4;
  }
  
  update() {
    if (this.x > this.canvasWidth || this.x < 0) this.speedX *= -1;
    if (this.y > this.canvasHeight || this.y < 0) this.speedY *= -1;
    this.x += this.speedX;
    this.y += this.speedY;
  }

  draw(ctx: CanvasRenderingContext2D) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'; // Using the same style as your main background
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
  }
}

export default function ChatAreaBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null); // Ref for the parent container

  useEffect(() => {
    const canvas = canvasRef.current;
    // We get the container to size our canvas properly
    const container = containerRef.current?.parentElement; 
    if (!canvas || !container) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let dots: Dot[] = [];
    let animationFrameId: number;

    const setCanvasDimensions = () => {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
    };

    const init = () => {
      dots = [];
      for (let i = 0; i < 50; i++) { // Create 50 small dots
        dots.push(new Dot(canvas.width, canvas.height));
      }
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const dot of dots) {
        dot.update();
        dot.draw(ctx);
      }
      animationFrameId = requestAnimationFrame(animate);
    };

    const handleResize = () => {
      setCanvasDimensions();
      init();
    };

    setCanvasDimensions();
    init();
    animate();

    // Use ResizeObserver to detect if the container size changes
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      resizeObserver.unobserve(container);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div ref={containerRef} className="absolute inset-0 z-0">
      <canvas ref={canvasRef} />
    </div>
  );
}