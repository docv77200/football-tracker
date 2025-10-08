'use client';

import { useEffect, useRef, useState } from 'react';

interface PlayAnimationProps {
  playType: 'RUN' | 'PASS' | 'PUNT' | 'KICK' | 'PENALTY';
  player: string;
  gain: number;
  team: string;
}

export default function PlayAnimation({ playType, player, gain, team }: PlayAnimationProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const animationFrameRef = useRef<number>(0);

  useEffect(() => {
    if (!isPlaying) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Canvas settings
    const width = 600;
    const height = 350;
    const pixelsPerYard = width / 40; // Show 40 yards of field
    
    // Starting positions
    const qbX = 100;
    const qbY = height / 2;
    const finalX = Math.min(qbX + Math.max(gain, 0) * pixelsPerYard, width - 50);
    
    let frameCount = 0;
    const totalFrames = 120; // 2 seconds at 60fps

    function drawField() {
      if (!ctx) return;
      
      // Field background
      ctx.fillStyle = '#2d5016';
      ctx.fillRect(0, 0, width, height);
      
      // Yard lines (every 5 yards)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.3)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= 40; i += 5) {
        const x = i * pixelsPerYard;
        ctx.beginPath();
        ctx.moveTo(x, 50);
        ctx.lineTo(x, height - 50);
        ctx.stroke();
        
        // Yard numbers
        ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
        ctx.font = '12px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(i.toString(), x, 40);
      }
    }

    function drawPlayer(x: number, y: number, color: string, label: string) {
      if (!ctx) return;
      
      // Player circle
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, y, 10, 0, Math.PI * 2);
      ctx.fill();
      
      // Outline
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Label
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, x, y - 18);
    }

    function drawOLine(x: number, y: number) {
      if (!ctx) return;
      
      // 5 offensive linemen
      const spacing = 20;
      const startX = x - (spacing * 2);
      
      for (let i = 0; i < 5; i++) {
        ctx.fillStyle = '#FFA500';
        ctx.beginPath();
        ctx.arc(startX + (i * spacing), y, 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    function drawBall(x: number, y: number) {
      if (!ctx) return;
      
      ctx.fillStyle = '#8B4513';
      ctx.beginPath();
      ctx.ellipse(x, y, 6, 4, Math.PI / 4, 0, Math.PI * 2);
      ctx.fill();
      
      // Laces
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(x - 2 + i * 2, y - 2);
        ctx.lineTo(x - 2 + i * 2, y + 2);
        ctx.stroke();
      }
    }

    function drawFlag(x: number, y: number, fallProgress: number) {
      if (!ctx) return;
      
      // Flag pole
      const poleY = y - (1 - fallProgress) * 50;
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x, poleY);
      ctx.lineTo(x, poleY + 30);
      ctx.stroke();
      
      // Yellow flag
      ctx.fillStyle = '#FFD700';
      ctx.beginPath();
      ctx.moveTo(x, poleY);
      ctx.lineTo(x + 20, poleY + 5);
      ctx.lineTo(x + 15, poleY + 12);
      ctx.lineTo(x, poleY + 10);
      ctx.closePath();
      ctx.fill();
      
      ctx.strokeStyle = '#000';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    function drawGoalPost(x: number) {
      if (!ctx) return;
      
      // Uprights
      ctx.strokeStyle = '#FFD700';
      ctx.lineWidth = 4;
      
      // Left upright
      ctx.beginPath();
      ctx.moveTo(x - 30, height - 50);
      ctx.lineTo(x - 30, 50);
      ctx.stroke();
      
      // Right upright
      ctx.beginPath();
      ctx.moveTo(x + 30, height - 50);
      ctx.lineTo(x + 30, 50);
      ctx.stroke();
      
      // Crossbar
      ctx.beginPath();
      ctx.moveTo(x - 30, 100);
      ctx.lineTo(x + 30, 100);
      ctx.stroke();
    }

    function animate() {
      if (!ctx || !canvas) return;
      
      drawField();
      
      const progress = Math.min(frameCount / totalFrames, 1);
      const easeProgress = 1 - Math.pow(1 - progress, 3); // Ease out cubic
      
      if (playType === 'PENALTY') {
        // PENALTY ANIMATION - Just a flag falling
        const flagX = width / 2;
        const flagY = height / 2;
        
        // Flag falls down over first 40% of animation
        const fallProgress = Math.min(progress * 2.5, 1);
        drawFlag(flagX, flagY, fallProgress);
        
        // "PENALTY" text appears after flag falls
        if (fallProgress > 0.8) {
          ctx.fillStyle = '#FFD700';
          ctx.font = 'bold 24px monospace';
          ctx.textAlign = 'center';
          ctx.fillText('PENALTY', width / 2, height / 2 + 60);
          
          ctx.fillStyle = '#fff';
          ctx.font = '16px monospace';
          ctx.fillText(`${Math.abs(gain)} yards`, width / 2, height / 2 + 85);
        }
        
      } else if (playType === 'KICK') {
        // FIELD GOAL/KICK ANIMATION
        const kickerX = qbX;
        const kickerY = qbY;
        const goalPostX = width - 80;
        
        // Draw goal posts
        drawGoalPost(goalPostX);
        
        // Kicker
        drawPlayer(kickerX, kickerY, '#0066CC', 'K');
        
        // Ball trajectory (high arc toward goal post)
        const kickProgress = Math.min(progress * 1.2, 1);
        const ballX = kickerX + (kickProgress * (goalPostX - kickerX));
        const ballY = kickerY - (Math.sin(kickProgress * Math.PI) * 120);
        
        if (kickProgress < 1) {
          drawBall(ballX, ballY);
        }
        
        // "GOOD!" or "MISS!" text at end
        if (kickProgress >= 0.95) {
          const isGood = gain >= 0; // Assuming positive gain means successful kick
          ctx.fillStyle = isGood ? '#00FF00' : '#FF0000';
          ctx.font = 'bold 32px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(isGood ? 'GOOD!' : 'MISS!', width / 2, 150);
        }
        
      } else if (playType === 'PUNT') {
        // PUNT ANIMATION
        const punterX = qbX;
        const punterY = qbY;
        const returnerStartX = qbX + (25 * pixelsPerYard);
        
        // Punter
        drawPlayer(punterX, punterY, '#0066CC', 'P');
        
        // Ball in air (high arc)
        const puntPhase = Math.min(progress * 1.5, 1);
        const catchPhase = Math.max((progress - 0.67) * 3, 0);
        
        if (puntPhase < 1) {
          const ballX = punterX + (puntPhase * (returnerStartX - punterX));
          const ballY = punterY - (Math.sin(puntPhase * Math.PI) * 140);
          drawBall(ballX, ballY);
        }
        
        // Returner appears and catches
        if (progress > 0.5) {
          const returnerX = returnerStartX + (catchPhase * (finalX - returnerStartX));
          drawPlayer(returnerX, qbY, '#CC0000', 'R');
        }
        
      } else if (playType === 'PASS') {
        // PASS PLAY ANIMATION
        const oLineX = qbX + (5 * pixelsPerYard);
        drawOLine(oLineX, qbY);
        drawPlayer(qbX, qbY, '#0066CC', 'QB');
        
        const throwPhase = Math.min(progress * 2.5, 1);
        const catchPhase = Math.max((progress - 0.4) * 1.67, 0);
        
        const receiverStartX = qbX + (15 * pixelsPerYard);
        const receiverY = qbY - 50;
        const receiverCurrentX = receiverStartX + (catchPhase * (finalX - receiverStartX));
        
        if (throwPhase < 1) {
          const ballX = qbX + (throwPhase * (receiverStartX - qbX));
          const ballY = qbY - (Math.sin(throwPhase * Math.PI) * 80);
          drawBall(ballX, ballY);
        }
        
        drawPlayer(receiverCurrentX, receiverY, '#0066CC', 'WR');
        
        if (catchPhase > 0.3) {
          const defenderProgress = Math.min((catchPhase - 0.3) * 1.5, 1);
          const defenderX = receiverCurrentX - 15;
          const defenderY = receiverY + (40 - defenderProgress * 40);
          drawPlayer(defenderX, defenderY, '#CC0000', 'D');
        }
        
      } else if (playType === 'RUN') {
        // RUN PLAY ANIMATION
        const oLineX = qbX + (5 * pixelsPerYard);
        drawOLine(oLineX, qbY);
        drawPlayer(qbX, qbY, '#0066CC', 'QB');
        
        const rbCurrentX = qbX + (easeProgress * (finalX - qbX));
        drawPlayer(rbCurrentX, qbY, '#0066CC', 'RB');
        
        if (progress > 0.2) {
          const defenderProgress = Math.min((progress - 0.2) * 1.25, 1);
          const defenderX = rbCurrentX - 20;
          const defenderY = qbY + 50 - (defenderProgress * 50);
          drawPlayer(defenderX, defenderY, '#CC0000', 'D');
        }
      }
      
      // Draw gain line (not for penalty/kick)
      if (playType !== 'PENALTY' && playType !== 'KICK') {
        ctx.strokeStyle = gain > 0 ? '#FFD700' : '#FF4444';
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        ctx.beginPath();
        ctx.moveTo(finalX, 50);
        ctx.lineTo(finalX, height - 50);
        ctx.stroke();
        ctx.setLineDash([]);
        
        ctx.fillStyle = gain > 0 ? '#FFD700' : '#FF4444';
        ctx.font = 'bold 16px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(`${gain > 0 ? '+' : ''}${gain} YDS`, finalX, 25);
      }
      
      // Player name at bottom
      ctx.fillStyle = '#fff';
      ctx.font = '14px monospace';
      ctx.textAlign = 'center';
      ctx.fillText(player, width / 2, height - 15);
      
      frameCount++;
      
      if (frameCount < totalFrames) {
        animationFrameRef.current = requestAnimationFrame(animate);
      } else {
        setIsPlaying(false);
      }
    }
    
    animate();
    
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, playType, gain, player]);

  return (
    <div className="flex flex-col items-center gap-4">
      <canvas 
        ref={canvasRef} 
        width={600} 
        height={350}
        className="border-2 border-gray-300 rounded-lg bg-gray-900"
      />
      <button
        onClick={() => {
          setIsPlaying(true);
        }}
        disabled={isPlaying}
        className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold transition-colors"
      >
        {isPlaying ? '▶ Playing...' : '🔄 Replay Animation'}
      </button>
      <div className="text-sm text-gray-600 text-center">
        <p><strong>{team}</strong> • {playType}</p>
      </div>
    </div>
  );
}