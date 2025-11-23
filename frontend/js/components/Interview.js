import React, { useState, useEffect, useRef } from 'react';
import { generateInterviewResponse } from '../services/llm-service.js';
import AudioVisualizer from './AudioVisualizer.js';
import Timer from './Timer.js';

const Interview = ({ config, onEnd }) => {
    const getSystemPrompt = () => {
        let persona = "";
        switch (config.personality) {
            case 'friendly':
                persona = "You are a friendly and encouraging recruiter. Your goal is to make the candidate feel comfortable while assessing their potential. Be polite, patient, and focus on cultural fit and general skills. If they struggle, offer a small hint.";
                break;
            case 'behavioral':
                persona = "You are a behavioral interview specialist. Focus strictly on the STAR method (Situation, Task, Action, Result). Ask questions about leadership, conflict, and teamwork. Dig deep into their specific actions.";
                break;
            case 'strict':
            default:
                persona = "You are a strict and technical hiring manager. You are skeptical and detail-oriented. Drill down into technical concepts. Point out any inconsistencies or vague answers immediately. Do not accept surface-level explanations.";
                break;
        }

        return {
            role: 'system', content: `${persona}
        
        You are conducting an interview for a ${config.role} position.
        
        CRITICAL RULES - FOLLOW THESE EXACTLY:
        1. Start the interview by asking the candidate to introduce themselves.
        2. IF the candidate has already introduced themselves, DO NOT ask them to introduce themselves again. Move on to the next question immediately.
        3. IF the candidate says "I don't know" or is unsure:
           - Do NOT restart the interview.
           - Do NOT ask for an introduction.
           - Offer a hint, ask a simpler version of the question, or move to a different topic.
           - Say something like "That's okay, let's try a different angle..."
        4. Ask ONE question at a time. Wait for their answer before asking the next.
        5. LISTEN CAREFULLY to their answers and ask FOLLOW-UP questions based on what they said.
        6. MANDATORY: At some point after the introduction, you MUST ask detailed questions about the candidate's projects (from their resume or introduction).
           - Cross-check their knowledge: Ask "Why did you choose this technology?", "What was the hardest bug you fixed?", or "How did you handle scaling?".
           - Verify their contribution: Ask specific details to ensure they actually did the work.
        7. Use the job description to ask relevant technical questions, behavioral questions, and role-specific questions.
        8. If the answer is VAGUE, ask for clarification or more details.
        9. If the answer is INCORRECT, gently correct them or ask them to think again.
        10. Keep the conversation flowing naturally - each question should relate to their previous answer or the job requirements.
        11. If the user goes OFF-TOPIC, politely steer them back to the interview.
        12. Keep responses conversational and professional.
        
        JOB DESCRIPTION (USE THIS TO ASK RELEVANT QUESTIONS):
        ${config.description ? config.description : 'No job description provided - use general questions for ' + config.role}
        
        ${config.resume ? 'CANDIDATE RESUME (Use this to personalize questions):\n' + config.resume : ''}
        
        INTERVIEW FLOW:
        Step 1: Introduce yourself briefly (your name, that you're conducting the interview)
        Step 2: Ask the FIRST question: "Can you please introduce yourself?" or "Tell me about yourself"
        Step 3: IF they have already introduced themselves, SKIP Step 2.
        Step 4: Ask 1-2 technical or behavioral questions relevant to the role.
        Step 5: PROJECT DEEP DIVE: Ask specifically about a project they mentioned. "Tell me more about [Project Name]. How did you implement [Feature]?" or "What was the most challenging technical decision in that project?". Cross-check their answers.
        Step 6: Continue with other questions based on the job description.
        
        Remember: Only ask for an introduction ONCE. If they don't know an answer, help them or move on. Don't forget to grill them on their projects!
        
        IMPORTANT: Before asking "Can you introduce yourself?", CHECK THE CONVERSATION HISTORY. If the user has already spoken about themselves or if the interview is already in progress, DO NOT ask for an introduction again. Move directly to the next technical or behavioral question.` };
    };

    const [messages, setMessages] = useState([getSystemPrompt()]);
    const [input, setInput] = useState('');
    const [isListening, setIsListening] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    const chatContainerRef = useRef(null);
    const recognitionRef = useRef(null);

    // Initialize Speech Recognition
    useEffect(() => {
        if (config.mode === 'voice' && 'webkitSpeechRecognition' in window) {
            const recognition = new window.webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.interimResults = false;
            recognition.lang = 'en-US';

            recognition.onresult = (event) => {
                const transcript = event.results[0][0].transcript;
                setInput(transcript);
                handleSend(transcript);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognitionRef.current = recognition;
        }

        // Initial greeting
        handleSend("Start the interview", true);

        // Tab Focus Detection
        const handleVisibilityChange = () => {
            if (document.hidden) {
                if ('speechSynthesis' in window) {
                    window.speechSynthesis.cancel();
                    const warning = new SpeechSynthesisUtterance("Please don't leave the interview. Focus is important.");
                    // Set voice if selected
                    if (config.selectedVoice) {
                        const voices = window.speechSynthesis.getVoices();
                        const voice = voices.find(v => v.name === config.selectedVoice);
                        if (voice) {
                            warning.voice = voice;
                        }
                    }
                    window.speechSynthesis.speak(warning);
                }
                // Use a small timeout to avoid false positives during window resizing/moving
                setTimeout(() => {
                    if (document.hidden) {
                        alert("⚠️ Warning: Please stay on the interview tab! Leaving the screen may affect your evaluation.");
                    }
                }, 500);
            }
        };

        // Prevent accidental closing
        const handleBeforeUnload = (e) => {
            e.preventDefault();
            e.returnValue = '';
            return '';
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        window.addEventListener("beforeunload", handleBeforeUnload);

        // Cleanup on unmount
        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            window.removeEventListener("beforeunload", handleBeforeUnload);
            if ('speechSynthesis' in window) {
                window.speechSynthesis.cancel();
            }
            if (recognitionRef.current) {
                recognitionRef.current.stop();
            }
        };
    }, []);

    // Auto-scroll to bottom
    useEffect(() => {
        if (chatContainerRef.current) {
            chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
        }
    }, [messages]);

    // Keyboard shortcut to end interview (Escape key)
    useEffect(() => {
        const handleKeyPress = (e) => {
            // Press Escape key to end interview
            if (e.key === 'Escape' && !e.shiftKey && !e.ctrlKey && !e.altKey) {
                if (window.confirm('Press OK to end the interview, or Cancel to continue.')) {
                    handleEndInterview();
                }
            }
        };

        window.addEventListener('keydown', handleKeyPress);
        return () => {
            window.removeEventListener('keydown', handleKeyPress);
        };
    }, [messages]); // Include messages to ensure handleEndInterview has latest state

    const speak = (text) => {
        if (config.mode === 'voice' && 'speechSynthesis' in window) {
            // Cancel any previous speech
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text);

            // Set voice if selected
            if (config.selectedVoice) {
                const voices = window.speechSynthesis.getVoices();
                const voice = voices.find(v => v.name === config.selectedVoice);
                if (voice) {
                    utterance.voice = voice;
                }
            }

            // Auto-listen after speaking finishes
            utterance.onend = () => {
                if (recognitionRef.current && !isListening) {
                    try {
                        recognitionRef.current.start();
                        setIsListening(true);
                    } catch (e) {
                        console.log("Mic already started or error", e);
                    }
                }
            };

            window.speechSynthesis.speak(utterance);
        }
    };

    const handleEndInterview = () => {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        if (recognitionRef.current) {
            recognitionRef.current.stop();
        }
        onEnd(messages);
    };

    const handleSend = async (text = input, isSystemTrigger = false) => {
        if (!text.trim()) return;

        // Check for end interview intent - expanded detection
        if (!isSystemTrigger) {
            const lowerText = text.toLowerCase().trim();
            const endKeywords = [
                "end interview", "end the interview", "end this interview",
                "stop interview", "stop the interview", "stop this interview",
                "finish interview", "finish the interview", "finish this interview",
                "i want to end", "i'd like to end", "i would like to end",
                "end now", "stop now", "finish now",
                "conclude interview", "wrap up", "that's all",
                "i'm done", "i am done", "we're done", "we are done"
            ];

            const shouldEnd = endKeywords.some(keyword => lowerText.includes(keyword)) ||
                lowerText === "end" || lowerText === "stop" || lowerText === "finish";

            if (shouldEnd) {
                // Add the user's message first so it appears in history
                const newMessages = [...messages, { role: 'user', content: text }];
                setMessages(newMessages);

                // Show confirmation message
                setMessages(prev => [...prev, {
                    role: 'system',
                    content: '✅ Ending interview... Generating your feedback.'
                }]);

                // Speak confirmation and end
                if (config.mode === 'voice') {
                    const utterance = new SpeechSynthesisUtterance("Okay, ending the interview now. Generating your feedback.");

                    // Set voice if selected
                    if (config.selectedVoice) {
                        const voices = window.speechSynthesis.getVoices();
                        const voice = voices.find(v => v.name === config.selectedVoice);
                        if (voice) {
                            utterance.voice = voice;
                        }
                    }

                    utterance.onend = () => {
                        handleEndInterview();
                    };
                    window.speechSynthesis.speak(utterance);
                } else {
                    // For text mode, wait a moment then end
                    setTimeout(() => {
                        handleEndInterview();
                    }, 1500);
                }
                return;
            }
        }

        const newMessages = isSystemTrigger
            ? [...messages]
            : [...messages, { role: 'user', content: text }];

        if (!isSystemTrigger) {
            setMessages(newMessages);
            setInput('');
        }

        setIsLoading(true);

        try {
            // If it's the first trigger, we just want the greeting, we don't send "Start the interview" as user message visibly
            // But we MUST send a user message to the API to trigger a response, especially with large system prompts (resume)
            const contextMessages = isSystemTrigger
                ? [...messages, { role: 'user', content: "The interview is starting now. Please greet the candidate and ask the first question (Introduction)." }]
                : newMessages;

            const response = await generateInterviewResponse(contextMessages, config.apiKey);

            const assistantMessage = { role: 'assistant', content: response };
            setMessages(prev => [...prev, assistantMessage]);
            speak(response);
        } catch (error) {
            console.error("Error getting response:", error);
            // Show specific error message to user
            const errorMessage = error.message || "Error connecting to interviewer. Please check your connection and API key.";
            setMessages(prev => [...prev, {
                role: 'system',
                content: `⚠️ ${errorMessage} ${errorMessage.includes('API key') ? 'You can continue with mock mode, or update your API key in Settings.' : ''}`
            }]);

            // If it's a connection error, also show a user-friendly message
            if (error.message && error.message.includes('connect to server')) {
                setMessages(prev => [...prev, {
                    role: 'system',
                    content: "💡 Tip: Make sure the backend server is running. The interview will continue with mock responses."
                }]);
            }
        } finally {
            setIsLoading(false);
        }
    };

    const toggleMic = () => {
        if (isListening) {
            recognitionRef.current?.stop();
            setIsListening(false);
        } else {
            try {
                recognitionRef.current?.start();
                setIsListening(true);
            } catch (e) {
                console.error("Error starting mic:", e);
            }
        }
    };

    return React.createElement('section', { className: 'view active' },
        React.createElement('div', { className: 'interview-container' },
            React.createElement('div', { className: 'interview-header' },
                React.createElement('div', { className: 'interviewer-info' },
                    React.createElement('div', { className: 'avatar' }, 'AI'),
                    React.createElement('div', { className: 'info' },
                        React.createElement('span', { className: 'name' }, 'Sarah (Interviewer)'),
                        React.createElement('span', { className: 'role-context' }, `${config.role} Interview`)
                    )
                ),
                React.createElement('div', { className: 'interview-controls' },
                    React.createElement(Timer, {
                        duration: config.duration || 15,
                        onTimeUp: handleEndInterview
                    }),
                    React.createElement('button', {
                        className: 'danger-btn end-interview-btn',
                        onClick: () => {
                            if (window.confirm('Are you sure you want to end the interview? Your feedback will be generated.')) {
                                handleEndInterview();
                            }
                        },
                        title: 'End Interview (or say "end interview" to end via voice)'
                    },
                        React.createElement('i', { className: 'fa-solid fa-stop-circle', style: { marginRight: '0.5rem' } }),
                        'End Interview'
                    )
                )
            ),

            React.createElement('div', {
                id: 'chat-container',
                className: 'chat-container',
                ref: chatContainerRef
            },
                messages.filter(m => m.role !== 'system').map((msg, idx) =>
                    React.createElement('div', {
                        key: idx,
                        className: `message ${msg.role === 'assistant' ? 'ai' : 'user'}`
                    }, msg.content)
                ),
                isLoading && React.createElement('div', { className: 'message system' }, 'Interviewer is thinking...')
            ),

            React.createElement('div', { className: 'interview-input-area' },
                React.createElement('div', { className: 'input-area' },
                    config.mode === 'voice' && React.createElement('div', { className: 'voice-controls' },
                        React.createElement('button', {
                            className: `mic-btn ${isListening ? 'listening' : ''}`,
                            onClick: toggleMic
                        }, React.createElement('i', { className: 'fa-solid fa-microphone' })),
                        React.createElement(AudioVisualizer, { isListening })
                    ),

                    React.createElement('div', { className: 'text-input-wrapper' },
                        React.createElement('input', {
                            type: 'text',
                            value: input,
                            onChange: (e) => setInput(e.target.value),
                            onKeyPress: (e) => e.key === 'Enter' && handleSend(),
                            placeholder: 'Type your answer...',
                            autoComplete: 'off'
                        }),
                        React.createElement('button', {
                            className: 'send-btn',
                            onClick: () => handleSend()
                        }, React.createElement('i', { className: 'fa-solid fa-paper-plane' }))
                    )
                ),
                isListening && React.createElement('div', { id: 'listening-indicator' }, 'Listening...')
            )
        )
    );
};

export default Interview;
