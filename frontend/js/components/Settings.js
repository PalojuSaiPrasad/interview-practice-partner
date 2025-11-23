import React from 'react';

const Settings = ({ theme, setTheme, apiKey, setApiKey, onBack }) => {
    return React.createElement('section', { className: 'view active' },
        React.createElement('div', { className: 'setup-container' },
            React.createElement('h2', null, 'App Settings'),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', null, 'Appearance'),
                React.createElement('div', { className: 'mode-selector' },
                    [
                        { id: 'dark', icon: 'fa-moon', label: 'Dark Mode' },
                        { id: 'light', icon: 'fa-sun', label: 'Light Mode' }
                    ].map(t =>
                        React.createElement('button', {
                            key: t.id,
                            className: `mode-btn ${theme === t.id ? 'active' : ''}`,
                            onClick: () => setTheme(t.id),
                            style: { fontSize: '0.9rem', padding: '0.8rem' }
                        },
                            React.createElement('i', { className: `fa-solid ${t.icon}` }),
                            ` ${t.label}`
                        )
                    )
                )
            ),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', { htmlFor: 'api-key' }, 'OpenAI API Key'),
                React.createElement('input', {
                    type: 'password',
                    id: 'api-key',
                    value: apiKey,
                    onChange: (e) => setApiKey(e.target.value),
                    placeholder: 'sk-...'
                }),
                React.createElement('p', { style: { fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' } },
                    'Your key is stored locally and never sent to our servers.'
                )
            ),

            React.createElement('div', { className: 'setup-actions', style: { justifyContent: 'center' } },
                React.createElement('button', { className: 'secondary-btn', onClick: onBack }, 'Back to Home')
            )
        )
    );
};

export default Settings;
