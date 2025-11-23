import React, { useState, useEffect } from 'react';

const Setup = ({ onStart, onBack }) => {
    const [role, setRole] = useState('Engineering Intern');
    const [description, setDescription] = useState('');
    const [resume, setResume] = useState('');
    const [mode, setMode] = useState('voice');
    const [duration, setDuration] = useState(15);
    const [personality, setPersonality] = useState('strict');
    const [error, setError] = useState('');
    const [isExtractingPDF, setIsExtractingPDF] = useState(false);
    const [fileName, setFileName] = useState('');
    const [pdfjsReady, setPdfjsReady] = useState(false);

    // Check if PDF.js is loaded
    useEffect(() => {
        const checkPDFjs = () => {
            if (window.pdfjsLib) {
                setPdfjsReady(true);
                if (window.pdfjsLib.GlobalWorkerOptions) {
                    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                }
            } else {
                // Wait a bit and check again
                setTimeout(checkPDFjs, 500);
            }
        };
        checkPDFjs();
    }, []);

    // Set file input accept attribute after mount - try multiple formats
    useEffect(() => {
        const fileInput = document.getElementById('resume-upload');
        if (fileInput) {
            // Try different accept formats to ensure PDFs show up
            // Some browsers prefer extensions, others prefer MIME types
            const acceptValue = '.pdf,application/pdf,.txt,text/plain,.md,text/markdown,.json,application/json';
            fileInput.setAttribute('accept', acceptValue);
            fileInput.accept = acceptValue;
            console.log('File input accept attribute set to:', fileInput.accept);

            // Also try without accept to show all files (user can still select PDFs)
            // Uncomment the line below if PDFs still don't show
            // fileInput.removeAttribute('accept');
        }
    }, []);

    // Extract text from PDF using PDF.js
    const extractTextFromPDF = async (file) => {
        try {
            setIsExtractingPDF(true);
            console.log('Starting PDF extraction...');

            // Wait for PDF.js to be available
            let pdfjsLib = window.pdfjsLib;

            // If PDF.js is not loaded, wait a bit and try again
            if (!pdfjsLib) {
                console.log('PDF.js not found, waiting for it to load...');
                // Wait for the script to load
                await new Promise((resolve, reject) => {
                    let attempts = 0;
                    const checkPDFjs = setInterval(() => {
                        attempts++;
                        if (window.pdfjsLib) {
                            clearInterval(checkPDFjs);
                            pdfjsLib = window.pdfjsLib;
                            console.log('PDF.js loaded successfully');
                            resolve();
                        } else if (attempts > 30) {
                            clearInterval(checkPDFjs);
                            reject(new Error('PDF.js library failed to load. Please refresh the page and try again.'));
                        }
                    }, 200);
                });
            }

            // Set up PDF.js worker
            if (pdfjsLib.GlobalWorkerOptions) {
                pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
                console.log('PDF.js worker configured');
            }

            console.log('Reading PDF file...');
            const arrayBuffer = await file.arrayBuffer();
            console.log('PDF file read, size:', arrayBuffer.byteLength, 'bytes');

            const loadingTask = pdfjsLib.getDocument({
                data: arrayBuffer,
                useSystemFonts: true,
                verbosity: 0 // Suppress warnings
            });

            console.log('Loading PDF document...');
            const pdf = await loadingTask.promise;
            console.log('PDF loaded, pages:', pdf.numPages);

            let fullText = '';
            const numPages = pdf.numPages;

            // Extract text from each page
            for (let pageNum = 1; pageNum <= numPages; pageNum++) {
                console.log(`Extracting text from page ${pageNum}/${numPages}...`);
                const page = await pdf.getPage(pageNum);
                const textContent = await page.getTextContent();

                // Extract text items and join them
                const pageText = textContent.items
                    .map(item => item.str || '')
                    .filter(str => str.trim().length > 0)
                    .join(' ');

                if (pageText.trim()) {
                    fullText += pageText + '\n\n';
                }
            }

            setIsExtractingPDF(false);
            console.log('PDF extraction complete, text length:', fullText.length);

            if (!fullText.trim()) {
                throw new Error('No text could be extracted from the PDF. The PDF might be image-based (scanned document) or corrupted. Please try a different PDF or convert it to text format.');
            }

            return fullText.trim();
        } catch (error) {
            console.error('Error extracting PDF text:', error);
            setIsExtractingPDF(false);

            if (error.message && error.message.includes('password')) {
                throw new Error('This PDF is password-protected. Please remove the password and try again.');
            } else if (error.message && (error.message.includes('Invalid PDF') || error.message.includes('Invalid'))) {
                throw new Error('Invalid PDF file. Please ensure the file is a valid PDF and try again.');
            } else if (error.message && error.message.includes('PDF.js')) {
                throw new Error('PDF.js library failed to load. Please refresh the page and try again.');
            } else {
                throw new Error(error.message || 'Failed to extract text from PDF. Please try again or use a text file instead.');
            }
        }
    };

    const handleStart = () => {
        // Validate required fields
        if (!role.trim()) {
            setError('Please enter a target role.');
            return;
        }
        if (!description.trim()) {
            setError('Job description is required. Please paste the job description to proceed.');
            return;
        }

        setError('');
        onStart({ role, description, resume, mode, duration, personality });
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) {
            setFileName('');
            setResume('');
            return;
        }

        // Reset the input so the same file can be selected again if needed
        e.target.value = '';

        setFileName(file.name);
        setResume(''); // Clear previous resume
        setError(''); // Clear previous errors

        try {
            // Check if it's a PDF file
            const isPDF = file.type === 'application/pdf' ||
                file.name.toLowerCase().endsWith('.pdf');

            console.log('File selected:', {
                name: file.name,
                type: file.type,
                size: file.size,
                isPDF: isPDF
            });

            // Validate file type
            const validExtensions = ['.pdf', '.txt', '.md', '.json'];
            const fileExtension = '.' + file.name.split('.').pop().toLowerCase();
            const isValidFile = isPDF || validExtensions.includes(fileExtension);

            if (!isValidFile) {
                setError(`Invalid file type. Please upload a PDF, TXT, MD, or JSON file.`);
                setFileName('');
                setResume('');
                return;
            }

            if (isPDF) {
                if (!pdfjsReady && !window.pdfjsLib) {
                    throw new Error('PDF.js library is not loaded. Please refresh the page and try again.');
                }

                console.log('Processing PDF file:', file.name);
                // Extract text from PDF
                const extractedText = await extractTextFromPDF(file);
                console.log('PDF text extracted, length:', extractedText.length);
                // Truncate if too long (approx 5k tokens) to avoid API limits
                if (extractedText.length > 20000) {
                    console.warn('Resume too long, truncating to 20000 characters');
                    extractedText = extractedText.substring(0, 20000) + '... [Truncated]';
                }
                setResume(extractedText);
                setError(''); // Clear any errors on success
            } else {
                // Handle text files (.txt, .md, .json)
                console.log('Processing text file:', file.name);
                const reader = new FileReader();
                reader.onload = (event) => {
                    let text = event.target.result;
                    if (text.length > 20000) {
                        console.warn('Resume too long, truncating to 20000 characters');
                        text = text.substring(0, 20000) + '... [Truncated]';
                    }
                    setResume(text);
                    setError(''); // Clear any errors on success
                };
                reader.onerror = () => {
                    setError('Error reading file. Please try again.');
                    setFileName('');
                    setResume('');
                };
                reader.readAsText(file);
            }
        } catch (error) {
            console.error('File upload error:', error);
            const errorMsg = error.message || 'Error processing file. Please try again.';
            setError(errorMsg);
            setFileName('');
            setResume('');
        }
    };

    return React.createElement('section', { className: 'view active' },
        React.createElement('div', { className: 'setup-container' },
            React.createElement('h2', null, 'Interview Setup'),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', { htmlFor: 'job-role' }, 'Target Role'),
                React.createElement('input', {
                    type: 'text',
                    id: 'job-role',
                    value: role,
                    onChange: (e) => setRole(e.target.value),
                    placeholder: 'e.g. Software Engineer'
                })
            ),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', { htmlFor: 'job-description' },
                    'Job Description ',
                    React.createElement('span', { style: { color: '#ef4444' } }, '*')
                ),
                React.createElement('textarea', {
                    id: 'job-description',
                    value: description,
                    onChange: (e) => {
                        setDescription(e.target.value);
                        if (error) setError('');
                    },
                    placeholder: 'Paste the complete job description here... This is required to tailor the interview questions.',
                    required: true,
                    style: error ? { borderColor: '#ef4444' } : {}
                }),
                error && React.createElement('div', {
                    style: {
                        color: '#ef4444',
                        fontSize: '0.875rem',
                        marginTop: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                    }
                },
                    React.createElement('i', { className: 'fa-solid fa-circle-exclamation' }),
                    error
                )
            ),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', { style: { marginBottom: '0.8rem', display: 'block' } }, 'Upload Resume / CV'),
                !pdfjsReady && React.createElement('div', {
                    style: {
                        fontSize: '0.85rem',
                        color: '#fbbf24',
                        marginBottom: '0.5rem',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.5rem'
                    }
                },
                    React.createElement('i', { className: 'fa-solid fa-circle-info' }),
                    'Loading PDF support...'
                ),
                React.createElement('div', { className: 'file-upload-container' },
                    React.createElement('input', {
                        type: 'file',
                        id: 'resume-upload',
                        accept: '.pdf,application/pdf,.txt,.md,.json',
                        onChange: handleFileUpload,
                        className: 'hidden-input',
                        disabled: isExtractingPDF
                    }),
                    React.createElement('button', {
                        type: 'button',
                        className: 'file-upload-btn',
                        style: isExtractingPDF ? {
                            opacity: 0.6,
                            cursor: 'wait',
                            pointerEvents: 'none'
                        } : {
                            cursor: 'pointer',
                            userSelect: 'none'
                        },
                        onClick: (e) => {
                            e.preventDefault();
                            if (!isExtractingPDF) {
                                const fileInput = document.getElementById('resume-upload');
                                if (fileInput) {
                                    fileInput.click();
                                }
                            }
                        }
                    },
                        React.createElement('i', { className: 'fa-solid fa-cloud-arrow-up' }),
                        isExtractingPDF ? ' Extracting...' : ' Choose File'
                    ),
                    isExtractingPDF ?
                        React.createElement('span', { className: 'file-status', style: { color: '#818cf8' } },
                            React.createElement('i', { className: 'fa-solid fa-spinner fa-spin' }),
                            ' Extracting text from PDF...'
                        ) :
                        resume ?
                            React.createElement('span', { className: 'file-status success' },
                                React.createElement('i', { className: 'fa-solid fa-circle-check' }),
                                ` Resume Loaded${fileName ? `: ${fileName}` : ''}`
                            ) :
                            React.createElement('span', { className: 'file-status' },
                                'No file chosen - Click "Choose File" to browse (PDF, TXT, MD, JSON files)'
                            )
                )
            ),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', null, 'Interview Duration'),
                React.createElement('div', { className: 'mode-selector' },
                    [15, 30, 45, 60].map(min =>
                        React.createElement('button', {
                            key: min,
                            className: `mode-btn ${duration === min ? 'active' : ''}`,
                            onClick: () => setDuration(min)
                        }, `${min} min`)
                    )
                )
            ),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', null, 'Interviewer Personality'),
                React.createElement('div', { className: 'mode-selector' },
                    [
                        { id: 'friendly', icon: 'fa-face-smile', label: 'Friendly Recruiter' },
                        { id: 'strict', icon: 'fa-user-tie', label: 'Strict Tech Lead' },
                        { id: 'behavioral', icon: 'fa-users', label: 'Behavioral Expert' }
                    ].map(p =>
                        React.createElement('button', {
                            key: p.id,
                            className: `mode-btn ${personality === p.id ? 'active' : ''}`,
                            onClick: () => setPersonality(p.id),
                            style: { fontSize: '0.9rem', padding: '0.8rem' }
                        },
                            React.createElement('i', { className: `fa-solid ${p.icon}` }),
                            ` ${p.label}`
                        )
                    )
                )
            ),

            React.createElement('div', { className: 'form-group' },
                React.createElement('label', null, 'Interview Mode'),
                React.createElement('div', { className: 'mode-selector' },
                    React.createElement('button', {
                        className: `mode-btn ${mode === 'voice' ? 'active' : ''}`,
                        onClick: () => setMode('voice')
                    },
                        React.createElement('i', { className: 'fa-solid fa-microphone' }),
                        ' Voice & Chat'
                    ),
                    React.createElement('button', {
                        className: `mode-btn ${mode === 'chat' ? 'active' : ''}`,
                        onClick: () => setMode('chat')
                    },
                        React.createElement('i', { className: 'fa-solid fa-keyboard' }),
                        ' Chat Only'
                    )
                )
            ),

            error && !error.includes('Job description') && React.createElement('div', {
                style: {
                    color: '#ef4444',
                    fontSize: '0.875rem',
                    marginBottom: '1rem',
                    padding: '0.75rem',
                    background: 'rgba(239, 68, 68, 0.1)',
                    borderRadius: '8px',
                    border: '1px solid rgba(239, 68, 68, 0.3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem'
                }
            },
                React.createElement('i', { className: 'fa-solid fa-circle-exclamation' }),
                error
            ),

            React.createElement('div', { className: 'setup-actions' },
                React.createElement('button', { className: 'secondary-btn', onClick: onBack }, 'Back'),
                React.createElement('button', {
                    className: 'primary-btn',
                    onClick: handleStart,
                    disabled: !description.trim() || !role.trim()
                }, 'Begin Interview')
            ),

            React.createElement('div', { className: 'tips-section', style: { marginTop: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '10px', fontSize: '0.9rem', color: '#ccc' } },
                React.createElement('h4', { style: { marginBottom: '0.5rem', color: '#fff' } }, '💡 Tips for Success:'),
                React.createElement('ul', { style: { paddingLeft: '1.2rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' } },
                    React.createElement('li', null, 'Speak clearly or type your answers.'),
                    React.createElement('li', null, 'Say "End Interview" at any time to finish.'),
                    React.createElement('li', null, 'Stay on this tab to avoid proctoring warnings!'),
                    React.createElement('li', null, 'Stuck? Ask "Can you give me a hint?"')
                )
            )
        )
    );
};

export default Setup;
