import React, { useState, useEffect } from 'react';

const Timer = ({ duration, onTimeUp }) => {
    // duration is in minutes
    const [timeLeft, setTimeLeft] = useState(duration * 60);

    useEffect(() => {
        if (timeLeft <= 0) {
            onTimeUp();
            return;
        }

        const interval = setInterval(() => {
            setTimeLeft(prev => prev - 1);
        }, 1000);

        return () => clearInterval(interval);
    }, [timeLeft, onTimeUp]);

    const formatTime = (seconds) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    // Alert color when less than 1 minute
    const isUrgent = timeLeft < 60;

    return React.createElement('div', {
        className: `timer-display ${isUrgent ? 'urgent' : ''}`
    },
        React.createElement('i', { className: 'fa-regular fa-clock' }),
        formatTime(timeLeft)
    );
};

export default Timer;
