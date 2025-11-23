import React from 'react';

const Landing = ({ onStart }) => {
    return React.createElement('section', { className: 'view active' },
        React.createElement('div', { className: 'hero' },
            React.createElement('h1', { style: { fontSize: '3.5rem', marginBottom: '1.5rem', lineHeight: '1.2' } },
                'Master Your ',
                React.createElement('span', { style: { color: 'var(--primary-color)', background: 'linear-gradient(120deg, var(--primary-color), var(--secondary-color))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' } }, 'Interview Skills')
            ),
            React.createElement('p', { style: { fontSize: '1.2rem', maxWidth: '700px', margin: '0 auto 3rem', color: 'var(--text-muted)' } },
                'Practice with an AI partner that adapts to your role, provides real-time feedback, and helps you land your dream job.'
            ),
            React.createElement('button', {
                className: 'cta-btn',
                onClick: onStart,
                style: { fontSize: '1.1rem', padding: '1rem 2.5rem', display: 'inline-flex', alignItems: 'center', gap: '0.8rem' }
            },
                'Start Practice Session',
                React.createElement('i', { className: 'fa-solid fa-arrow-right' })
            )
        ),
        React.createElement('div', { className: 'features' },
            React.createElement('div', { className: 'feature-card' },
                React.createElement('i', { className: 'fa-solid fa-microphone-lines' }),
                React.createElement('h3', null, 'Voice Interaction'),
                React.createElement('p', null, 'Speak naturally with our AI. It listens, understands, and responds just like a real interviewer.')
            ),
            React.createElement('div', { className: 'feature-card' },
                React.createElement('i', { className: 'fa-solid fa-brain' }),
                React.createElement('h3', null, 'Adaptive Intelligence'),
                React.createElement('p', null, 'Questions tailored to your specific role and resume. No generic scripts.')
            ),
            React.createElement('div', { className: 'feature-card' },
                React.createElement('i', { className: 'fa-solid fa-chart-line' }),
                React.createElement('h3', null, 'Detailed Feedback'),
                React.createElement('p', null, 'Get instant scoring on your technical accuracy, communication style, and confidence.')
            )
        )
    );
};

export default Landing;
