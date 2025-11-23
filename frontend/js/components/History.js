import React, { useState, useEffect } from 'react';

const History = ({ onBack }) => {
    const [history, setHistory] = useState([]);

    useEffect(() => {
        const saved = localStorage.getItem('interview_history');
        if (saved) {
            setHistory(JSON.parse(saved));
        }
    }, []);

    const clearHistory = () => {
        localStorage.removeItem('interview_history');
        setHistory([]);
    };

    return React.createElement('section', { className: 'view active' },
        React.createElement('div', { className: 'setup-container', style: { maxWidth: '800px' } },
            React.createElement('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' } },
                React.createElement('h2', { style: { margin: 0 } }, 'Interview History'),
                React.createElement('button', { className: 'danger-btn', onClick: clearHistory }, 'Clear History')
            ),

            history.length === 0
                ? React.createElement('p', { style: { textAlign: 'center', color: '#94a3b8' } }, 'No interviews recorded yet.')
                : React.createElement('div', { className: 'history-list' },
                    history.map((item, idx) =>
                        React.createElement('div', { key: idx, className: 'feature-card', style: { marginBottom: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
                            React.createElement('div', null,
                                React.createElement('h3', { style: { fontSize: '1.2rem' } }, item.role),
                                React.createElement('p', { style: { fontSize: '0.9rem' } }, new Date(item.date).toLocaleDateString() + ' ' + new Date(item.date).toLocaleTimeString())
                            ),
                            React.createElement('div', { style: { textAlign: 'right' } },
                                React.createElement('div', { className: 'score-circle', style: { width: '50px', height: '50px', fontSize: '1rem', margin: '0 0 0.5rem auto' } }, item.score || '?'),
                                React.createElement('span', { style: { fontSize: '0.8rem', color: '#94a3b8' } }, 'Score')
                            )
                        )
                    )
                ),

            React.createElement('div', { className: 'setup-actions', style: { justifyContent: 'center' } },
                React.createElement('button', { className: 'secondary-btn', onClick: onBack }, 'Back to Home')
            )
        )
    );
};

export default History;
