import React, { useState, useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';

// Components
import Landing from './components/Landing.js';
import Setup from './components/Setup.js';
import Interview from './components/Interview.js';
import Feedback from './components/Feedback.js';
import Navigation from './components/Navigation.js';
import History from './components/History.js';
import Settings from './components/Settings.js';

// Services
import { generateInterviewResponse, generateFeedback } from './services/llm-service.js';

const App = () => {
    const [currentView, setCurrentView] = useState('landing'); // landing, setup, interview, feedback, history, settings
    const [interviewConfig, setInterviewConfig] = useState({
        role: 'Engineering Intern',
        description: '',
        resume: '',
        mode: 'voice',
        apiKey: '',
        duration: 15
    });
    const [interviewHistory, setInterviewHistory] = useState([]);
    const [currentInterviewData, setCurrentInterviewData] = useState(null);
    const [theme, setTheme] = useState('dark');
    // Hardcoded key for user session as requested, now global
    const [apiKey, setApiKey] = useState('API_KEY');
    const [selectedVoice, setSelectedVoice] = useState(null);

    // Initialize theme from body class or local storage
    useEffect(() => {
        const savedTheme = localStorage.getItem('app_theme');
        if (savedTheme) {
            setTheme(savedTheme);
        } else {
            setTheme('dark');
        }
    }, []);

    // Update body class when theme changes
    useEffect(() => {
        if (theme === 'light') {
            document.body.classList.add('light-theme');
        } else {
            document.body.classList.remove('light-theme');
        }
        localStorage.setItem('app_theme', theme);
        // Apply theme immediately on mount
        if (theme === 'dark') {
            document.body.classList.remove('light-theme');
        }
    }, [theme]);

    const navigateTo = (view) => {
        setCurrentView(view);
    };

    const startSetup = () => {
        navigateTo('setup');
    };

    const startInterview = (config) => {
        // Merge setup config with global apiKey
        setInterviewConfig({ ...interviewConfig, ...config, apiKey, selectedVoice });
        setCurrentInterviewData({
            startTime: new Date(),
            messages: [],
            scores: null
        });
        navigateTo('interview');
    };

    const endInterview = async (messages) => {
        // Generate feedback using LLM
        const feedback = await generateFeedback(messages, interviewConfig);

        // Parse score for history
        let score = '?';
        try {
            if (typeof feedback === 'string') {
                const jsonMatch = feedback.match(/\{[\s\S]*\}/);
                if (jsonMatch) score = JSON.parse(jsonMatch[0]).score;
            } else {
                score = feedback.score;
            }
        } catch (e) { }

        const newHistoryItem = {
            role: interviewConfig.role,
            date: new Date(),
            score: score,
            feedback: feedback
        };

        // Save to local storage (backup)
        const existingHistory = JSON.parse(localStorage.getItem('interview_history') || '[]');
        localStorage.setItem('interview_history', JSON.stringify([newHistoryItem, ...existingHistory]));

        // Save to Backend API
        try {
            await fetch('/api/history', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newHistoryItem)
            });
        } catch (e) {
            console.error("Failed to save history to backend:", e);
        }

        setCurrentInterviewData(prev => ({
            ...prev,
            messages,
            endTime: new Date(),
            feedback
        }));
        navigateTo('feedback');
    };

    const restart = () => {
        navigateTo('landing');
    };

    return React.createElement('div', { className: 'app-container' },
        React.createElement(Navigation, { currentView, navigateTo }),
        React.createElement('main', { id: 'main-container' },
            currentView === 'landing' && React.createElement(Landing, { onStart: startSetup }),
            currentView === 'setup' && React.createElement(Setup, { onStart: startInterview, onBack: () => navigateTo('landing') }),
            currentView === 'history' && React.createElement(History, { onBack: () => navigateTo('landing') }),
            currentView === 'settings' && React.createElement(Settings, {
                theme: theme,
                setTheme: setTheme,
                apiKey: apiKey,
                setApiKey: setApiKey,
                selectedVoice: selectedVoice,
                setSelectedVoice: setSelectedVoice,
                onBack: () => navigateTo('landing')
            }),
            currentView === 'interview' && React.createElement(Interview, {
                config: interviewConfig,
                onEnd: endInterview
            }),
            currentView === 'feedback' && React.createElement(Feedback, {
                data: currentInterviewData,
                onRestart: restart
            })
        )
    );
};

const root = createRoot(document.getElementById('root'));
root.render(React.createElement(App));
