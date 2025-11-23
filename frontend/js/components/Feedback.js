import React, { useEffect, useState } from 'react';

const Feedback = ({ data, onRestart }) => {
    const { feedback } = data;

    // Parse feedback if it's a JSON string or object
    // Expecting format: { score: 85, communication: 90, technical: 80, strengths: [], improvements: [], takeaway: "" }
    // If it's raw text, we'll try to display it gracefully

    const [parsedFeedback, setParsedFeedback] = useState(null);

    useEffect(() => {
        if (typeof feedback === 'string') {
            try {
                // Try to find JSON in the string if it's wrapped in markdown
                const jsonMatch = feedback.match(/\{[\s\S]*\}/);
                if (jsonMatch) {
                    setParsedFeedback(JSON.parse(jsonMatch[0]));
                } else {
                    // Fallback for raw text
                    setParsedFeedback({
                        score: '?',
                        communication: '?',
                        technical: '?',
                        strengths: ['See detailed analysis below'],
                        improvements: [],
                        takeaway: feedback
                    });
                }
            } catch (e) {
                setParsedFeedback({
                    score: '?',
                    communication: '?',
                    technical: '?',
                    strengths: [],
                    improvements: [],
                    takeaway: feedback
                });
            }
        } else {
            setParsedFeedback(feedback);
        }
    }, [feedback]);

    if (!parsedFeedback) return React.createElement('div', null, 'Loading analysis...');

    return React.createElement('section', { className: 'view active' },
        React.createElement('h2', null, 'Interview Analysis'),
        React.createElement('div', { className: 'score-cards' },
            React.createElement('div', { className: 'score-card' },
                React.createElement('div', { className: 'score-circle' }, parsedFeedback.score || '?'),
                React.createElement('span', null, 'Overall Match')
            ),
            React.createElement('div', { className: 'score-card' },
                React.createElement('div', { className: 'score-circle' }, parsedFeedback.communication || '?'),
                React.createElement('span', null, 'Communication')
            ),
            React.createElement('div', { className: 'score-card' },
                React.createElement('div', { className: 'score-circle' }, parsedFeedback.technical || '?'),
                React.createElement('span', null, 'Technical')
            )
        ),

        React.createElement('div', { className: 'feedback-details' },
            React.createElement('div', { className: 'feedback-section' },
                React.createElement('h3', null,
                    React.createElement('i', { className: 'fa-solid fa-thumbs-up' }),
                    ' Strengths'
                ),
                React.createElement('ul', null,
                    (parsedFeedback.strengths || []).map((item, i) =>
                        React.createElement('li', { key: i }, item)
                    )
                )
            ),
            React.createElement('div', { className: 'feedback-section' },
                React.createElement('h3', null,
                    React.createElement('i', { className: 'fa-solid fa-circle-exclamation' }),
                    ' Areas for Improvement'
                ),
                React.createElement('ul', null,
                    (parsedFeedback.improvements || []).map((item, i) =>
                        React.createElement('li', { key: i }, item)
                    )
                )
            ),
            React.createElement('div', { className: 'feedback-section' },
                React.createElement('h3', null,
                    React.createElement('i', { className: 'fa-solid fa-lightbulb' }),
                    ' Key Takeaways'
                ),
                React.createElement('p', null, parsedFeedback.takeaway)
            )
        ),

        React.createElement('div', { className: 'feedback-actions' },
            React.createElement('button', { className: 'primary-btn', onClick: onRestart }, 'New Interview')
        )
    );
};

export default Feedback;
