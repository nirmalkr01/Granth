"use client";

import { useEffect, useRef } from 'react';

// --- Moved classes outside component for performance and clarity ---

// The Neuron Class (Interactive Particles)
class Neuron {
  x: number; y: number; size: number; baseX: number; baseY: number; density: number; distance: number = 0;
  
  constructor(canvas: HTMLCanvasElement) {
    this.x = Math.random() * canvas.width;
    this.y = Math.random() * canvas.height;
    this.size = Math.random() * 2 + 1;
    this.baseX = this.x;
    this.baseY = this.y;
    this.density = (Math.random() * 30) + 1;
  }

  draw(ctx: CanvasRenderingContext2D, pointerRadius: number) {
    const opacity = Math.max(0.05, 1 - this.distance / pointerRadius);
    ctx.fillStyle = `rgba(0, 200, 255, ${opacity})`;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
  }

  update(pointer: { x: number | null, y: number | null, radius: number }) {
    if (!pointer.x || !pointer.y) {
      if (this.x !== this.baseX) { this.x -= (this.x - this.baseX) / 20; }
      if (this.y !== this.baseY) { this.y -= (this.y - this.baseY) / 20; }
      this.distance = pointer.radius;
      return;
    }
    const dx = pointer.x - this.x;
    const dy = pointer.y - this.y;
    this.distance = Math.sqrt(dx * dx + dy * dy);
    const forceDirectionX = dx / this.distance;
    const forceDirectionY = dy / this.distance;
    const maxDistance = pointer.radius;
    const force = (maxDistance - this.distance) / maxDistance;
    const directionX = forceDirectionX * force * this.density;
    const directionY = forceDirectionY * force * this.density;
    if (this.distance < pointer.radius) {
      this.x -= directionX;
      this.y -= directionY;
    } else {
      if (this.x !== this.baseX) { this.x -= (this.x - this.baseX) / 20; }
      if (this.y !== this.baseY) { this.y -= (this.y - this.baseY) / 20; }
    }
  }
}

// The Dot Class (Constantly Moving Particles)
class Dot {
    x: number; y: number; size: number; speedX: number; speedY: number;

    constructor(canvas: HTMLCanvasElement) {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 1.5 + 0.5;
        this.speedX = Math.random() * 0.4 - 0.2;
        this.speedY = Math.random() * 0.4 - 0.2;
    }
    
    update(canvas: HTMLCanvasElement) {
        if (this.x > canvas.width || this.x < 0) this.speedX *= -1;
        if (this.y > canvas.height || this.y < 0) this.speedY *= -1;
        this.x += this.speedX;
        this.y += this.speedY;
    }

    draw(ctx: CanvasRenderingContext2D) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}


export default function AnimatedBackground() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const pointer = {
      x: null as number | null,
      y: null as number | null,
      radius: 0
    };

    const isMobile = window.innerWidth < 768;
    const numberOfNeurons = isMobile ? 40 : 70;
    const numberOfDots = isMobile ? 30 : 50;
    pointer.radius = isMobile ? 120 : 180;

    let neurons: Neuron[] = [];
    let dots: Dot[] = [];

    const setCanvasSize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    setCanvasSize();

    const init = () => {
      neurons = [];
      dots = [];
      for (let i = 0; i < numberOfNeurons; i++) {
        neurons.push(new Neuron(canvas)); // Pass canvas to constructor
      }
      for (let i = 0; i < numberOfDots; i++) {
        dots.push(new Dot(canvas)); // Pass canvas to constructor
      }
    };
    init();

    const connect = () => {
      const connectDistanceSq = isMobile ? 4000 : 6000;
      for (let a = 0; a < neurons.length; a++) {
        for (let b = a; b < neurons.length; b++) {
          const dx = neurons[a].x - neurons[b].x;
          const dy = neurons[a].y - neurons[b].y;
          const distanceSq = dx * dx + dy * dy;
          if (distanceSq < connectDistanceSq) {
            const distance = Math.sqrt(distanceSq);
            const opacityValue = 1 - (distance / Math.sqrt(connectDistanceSq));
            ctx.strokeStyle = `rgba(0, 150, 255, ${opacityValue * 0.3})`;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(neurons[a].x, neurons[a].y);
            ctx.lineTo(neurons[b].x, neurons[b].y);
            ctx.stroke();
          }
        }
      }
    };
    
    let animationFrameId: number;
    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      for (const dot of dots) {
        dot.update(canvas);
        dot.draw(ctx);
      }
      for (const neuron of neurons) {
        neuron.update(pointer);
        neuron.draw(ctx, pointer.radius);
      }
      connect();
      
      animationFrameId = requestAnimationFrame(animate);
    };
    animate();

    const updatePointerPosition = (x: number, y: number) => { pointer.x = x; pointer.y = y; };
    const handleMouseMove = (event: MouseEvent) => updatePointerPosition(event.x, event.y);
    const handleTouchMove = (event: TouchEvent) => { if (event.touches.length > 0) { updatePointerPosition(event.touches[0].clientX, event.touches[0].clientY); } };
    const handlePointerOut = () => { pointer.x = null; pointer.y = null; };
    const handleResize = () => { setCanvasSize(); init(); };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseout', handlePointerOut);
    window.addEventListener('touchmove', handleTouchMove);
    window.addEventListener('touchend', handlePointerOut);
    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseout', handlePointerOut);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handlePointerOut);
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return <canvas ref={canvasRef} className="fixed top-0 left-0 w-full h-full z-0 bg-gray-900" />;
}