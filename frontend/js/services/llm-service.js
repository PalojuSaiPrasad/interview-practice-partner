// Mock responses for demo purposes if no API key is provided
const MOCK_RESPONSES = [
    "Hello! I'm Sarah. I'll be conducting your interview today for the Engineering Intern position. To start, could you tell me a little bit about yourself and why you're interested in this role?",
    "That's great to hear. Given your background, could you describe a challenging technical problem you've faced recently and how you went about solving it?",
    "Interesting approach. Can you explain the time complexity of that solution? And would you do anything differently if you had to do it again?",
    "Thank you for sharing that. Moving on to system design, how would you design a simple URL shortener service like Bit.ly?",
    "That covers the basics. One last question: Do you have any questions for me about the team or the company?",
    "Thank you for your time today. We'll be in touch shortly!"
];

const MOCK_FEEDBACK = {
    score: 88,
    communication: 92,
    technical: 85,
    strengths: [
        "Clear and articulate communication style",
        "Good understanding of basic data structures",
        "Showed great enthusiasm for the role"
    ],
    improvements: [
        "Could go deeper into system scalability trade-offs",
        "Pause more often to check if the interviewer is following"
    ],
    takeaway: "Strong candidate with good potential. Technical foundation is solid, just needs more practice on system design concepts."
};

export const generateInterviewResponse = async (messages, apiKey) => {
    // If no API key, return smarter mock response
    if (!apiKey || apiKey.trim() === '') {
        const lastUserMessage = messages[messages.length - 1]?.content?.toLowerCase() || '';

        // Basic keyword matching for mock mode
        const lowerMessage = lastUserMessage.toLowerCase();
        if (lowerMessage.includes("don't know") ||
            lowerMessage.includes("not sure") ||
            lowerMessage.includes("no idea") ||
            lowerMessage.includes("idk") ||
            lowerMessage.includes("pass") ||
            lowerMessage.includes("clue") ||
            lowerMessage.includes("hint")) {
            return "That's okay. Honesty is important. However, in an interview, it's better to try to reason through the problem or ask for clarification. Let's try a simpler version: Can you explain the basic concept of this topic?";
        }

        if (lastUserMessage.length < 5) {
            return "Could you elaborate a bit more on that? I'd like to hear more details about your thought process.";
        }

        // Special case for start trigger
        if (lowerMessage.includes("start the interview")) {
            return MOCK_RESPONSES[0];
        }

        // Fallback to sequential questions if answer seems okay
        const userTurns = messages.filter(m => m.role === 'user').length;

        // Calculate index
        let index = userTurns % MOCK_RESPONSES.length;

        // If we wrapped around to 0 (Intro) and it's not the very first turn, skip the intro
        if (index === 0 && userTurns > 0) {
            index = 1;
        }

        return MOCK_RESPONSES[index];
    }

    // If API key exists, call Backend API Proxy first
    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                messages: messages,
                apiKey: apiKey
            })
        });

        // Check if response is ok
        if (!response.ok) {
            let errorMessage = `Server error: ${response.status}`;
            try {
                const errorData = await response.json();
                if (errorData.error) {
                    errorMessage = errorData.error.message || errorData.error || errorMessage;
                }
            } catch (e) {
                // If we can't parse error, use status text
                errorMessage = response.statusText || errorMessage;
            }

            console.error("API Error:", errorMessage);

            // If it's an authentication error, provide specific message
            if (response.status === 401 || response.status === 403) {
                throw new Error("Invalid API key. Please check your OpenAI API key in Settings.");
            }

            throw new Error(errorMessage);
        }

        const data = await response.json();

        // Check for errors in response data
        if (data.error) {
            const errorMsg = data.error.message || data.error || "Unknown API error";
            console.error("OpenAI API Error:", errorMsg);

            if (errorMsg.includes("Invalid API key") || errorMsg.includes("authentication")) {
                throw new Error("Invalid API key. Please check your OpenAI API key in Settings.");
            }
            throw new Error(errorMsg);
        }

        // Check if we have the expected response structure
        if (!data.choices || !data.choices[0] || !data.choices[0].message) {
            console.error("Unexpected API response structure:", data);
            throw new Error("Unexpected response from server. Please try again.");
        }

        return data.choices[0].message.content;
    } catch (error) {
        console.error("Backend API Error:", error);

        // If it's a network error
        if (error.name === 'TypeError' && error.message.includes('fetch')) {
            throw new Error("Cannot connect to server. Please make sure the server is running on port 8087.");
        }

        // Re-throw with the error message
        throw error;
    }
};

export const generateFeedback = async (messages, config) => {
    if (!config.apiKey) {
        return MOCK_FEEDBACK;
    }

    const prompt = `
        Analyze the following interview transcript for a ${config.role} position.
        Provide feedback in the following JSON format:
        {
            "score": <0-100 overall score>,
            "communication": <0-100 communication score>,
            "technical": <0-100 technical score>,
            "strengths": ["<strength 1>", "<strength 2>", ...],
            "improvements": ["<improvement 1>", "<improvement 2>", ...],
            "takeaway": "<summary paragraph>"
        }
        
        Transcript:
        ${messages.map(m => `${m.role}: ${m.content}`).join('\n')}
    `;

    try {
        const response = await fetch('/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                messages: [{ role: 'user', content: prompt }],
                apiKey: config.apiKey
            })
        });

        const data = await response.json();
        if (data.error) throw new Error(data.error.message);
        return data.choices[0].message.content;
    } catch (error) {
        console.error("Feedback API Error:", error);
        return MOCK_FEEDBACK;
    }
};
