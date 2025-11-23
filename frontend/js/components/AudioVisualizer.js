import React, { useEffect, useRef } from 'react';

const AudioVisualizer = ({ isListening }) => {
    const canvasRef = useRef(null);
    const animationRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        let width = canvas.width = 300;
        let height = canvas.height = 60;

        const draw = () => {
            ctx.clearRect(0, 0, width, height);

            if (isListening) {
                ctx.fillStyle = '#ef4444'; // Red for listening
                const bars = 10;
                const barWidth = width / bars;

                for (let i = 0; i < bars; i++) {
                    const barHeight = Math.random() * height;
                    const x = i * barWidth;
                    const y = (height - barHeight) / 2;
                    ctx.fillRect(x, y, barWidth - 2, barHeight);
                }
            } else {
                // Idle state
                ctx.fillStyle = '#6366f1'; // Primary color
                ctx.fillRect(0, height / 2 - 1, width, 2);
            }

            animationRef.current = requestAnimationFrame(draw);
        };

        draw();

        return () => {
            cancelAnimationFrame(animationRef.current);
        };
    }, [isListening]);

    return React.createElement('canvas', { ref: canvasRef, className: 'audio-visualizer' });
};

export default AudioVisualizer;
