import React, { useState, useEffect } from 'react';

const Settings = ({ theme, setTheme, apiKey, setApiKey, selectedVoice, setSelectedVoice, onBack }) => {
    const [voices, setVoices] = useState([]);

    useEffect(() => {
        const loadVoices = () => {
            const availableVoices = window.speechSynthesis.getVoices();
            setVoices(availableVoices);

            // Set default voice if none selected
            if (!selectedVoice && availableVoices.length > 0) {
                // Try to find a good default English voice
                const defaultVoice = availableVoices.find(v => v.name.includes('Google US English')) ||
                    availableVoices.find(v => v.lang === 'en-US') ||
                    availableVoices[0];
                if (defaultVoice) {
                    setSelectedVoice(defaultVoice.name);
                }
            }
        };

        loadVoices();

        // Chrome loads voices asynchronously
        if (window.speechSynthesis.onvoiceschanged !== undefined) {
            window.speechSynthesis.onvoiceschanged = loadVoices;
        }

        return () => {
            if (window.speechSynthesis.onvoiceschanged !== undefined) {
                window.speechSynthesis.onvoiceschanged = null;
            }
        };
    }, [selectedVoice, setSelectedVoice]);

    const handlePreviewVoice = (voiceName) => {
        const voice = voices.find(v => v.name === voiceName);
        if (voice) {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance("Hello, I will be your interviewer today.");
            utterance.voice = voice;
            window.speechSynthesis.speak(utterance);
        }
    };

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
                React.createElement('label', { htmlFor: 'voice-select' }, 'Interviewer Voice'),
                React.createElement('div', { style: { display: 'flex', gap: '10px' } },
                    React.createElement('select', {
                        id: 'voice-select',
                        value: selectedVoice || '',
                        onChange: (e) => {
                            setSelectedVoice(e.target.value);
                            handlePreviewVoice(e.target.value);
                        },
                        style: { flex: 1 }
                    },
                        voices.length === 0 && React.createElement('option', { value: '' }, 'Loading voices...'),
                        voices.map(voice =>
                            React.createElement('option', { key: voice.name, value: voice.name },
                                `${voice.name} (${voice.lang})`
                            )
                        )
                    ),
                    React.createElement('button', {
                        className: 'secondary-btn',
                        onClick: () => handlePreviewVoice(selectedVoice),
                        title: 'Preview Voice',
                        style: { width: 'auto', padding: '0 15px' }
                    }, React.createElement('i', { className: 'fa-solid fa-volume-high' }))
                ),
                React.createElement('p', { style: { fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' } },
                    'Select a voice for the interviewer. Click the speaker icon to preview.'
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
