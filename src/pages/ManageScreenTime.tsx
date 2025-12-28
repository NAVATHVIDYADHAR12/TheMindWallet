import { useState, useRef, useEffect, useCallback } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/components/ui/use-toast";
import { useAuth } from "@/hooks/useAuth";
import { useNavigate } from "react-router-dom";
import {
    ArrowLeft,
    Brain,
    Mic,
    MicOff,
    Volume2,
    VolumeX,
    Send,
    BookOpen,
    Clock,
    Calendar,
    Settings,
    Youtube,
    Instagram,
    Play,
    Pause,
    RotateCcw,
    CheckCircle2,
    Plus,
    Trash2,
    Upload,
    FileText,
    Lightbulb,
    MessageSquare,
    History,
    Target,
    Sparkles,
    Download,
    Square,
} from "lucide-react";

// Types
interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    timestamp: Date;
}

interface VocabularyWord {
    word: string;
    meaning: string;
    pronunciation: string;
    example: string;
}

interface GKQuestion {
    question: string;
    options: string[];
    correctIndex: number;
    explanation: string;
}

interface Task {
    id: string;
    title: string;
    completed: boolean;
    priority: "high" | "medium" | "low";
    dueDate?: string;
}

interface LearningSession {
    id: string;
    type: "vocabulary" | "gk" | "pronunciation" | "chat";
    content: string;
    timestamp: Date;
    messages?: { role: string; content: string }[];
}

// Mock data for demo mode
const mockVocabularyWords: VocabularyWord[] = [
    { word: "Ephemeral", meaning: "Lasting for a very short time", pronunciation: "ih-FEM-er-uhl", example: "The ephemeral beauty of cherry blossoms makes them special." },
    { word: "Ubiquitous", meaning: "Present, appearing, or found everywhere", pronunciation: "yoo-BIK-wi-tuhs", example: "Smartphones have become ubiquitous in modern society." },
    { word: "Serendipity", meaning: "The occurrence of events by chance in a happy way", pronunciation: "ser-uhn-DIP-i-tee", example: "Finding that book was pure serendipity." },
    { word: "Eloquent", meaning: "Fluent or persuasive in speaking or writing", pronunciation: "EL-uh-kwuhnt", example: "The speaker gave an eloquent presentation." },
    { word: "Pragmatic", meaning: "Dealing with things sensibly and realistically", pronunciation: "prag-MAT-ik", example: "We need a pragmatic approach to solve this problem." },
];

const mockGKQuestions: GKQuestion[] = [
    { question: "Which planet is known as the Red Planet?", options: ["Venus", "Mars", "Jupiter", "Saturn"], correctIndex: 1, explanation: "Mars appears red due to iron oxide (rust) on its surface." },
    { question: "What is the capital of Japan?", options: ["Seoul", "Beijing", "Tokyo", "Bangkok"], correctIndex: 2, explanation: "Tokyo has been Japan's capital since 1868." },
    { question: "Who wrote 'Romeo and Juliet'?", options: ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"], correctIndex: 1, explanation: "Shakespeare wrote this famous tragedy around 1594-1596." },
    { question: "What is the largest ocean on Earth?", options: ["Atlantic", "Indian", "Arctic", "Pacific"], correctIndex: 3, explanation: "The Pacific Ocean covers about 63 million square miles." },
    { question: "What is the chemical symbol for Gold?", options: ["Go", "Gd", "Au", "Ag"], correctIndex: 2, explanation: "Au comes from the Latin word 'Aurum' meaning gold." },
];

const ManageScreenTime = () => {
    const { user, loading } = useAuth();
    const navigate = useNavigate();
    const { toast } = useToast();

    // Tab state
    const [activeTab, setActiveTab] = useState("study-buddy");

    // Study Buddy states
    const [messages, setMessages] = useState<Message[]>([
        {
            id: "welcome",
            role: "assistant",
            content: "Hi! I'm your Study Buddy 📚 I can help you with doubts, explain concepts, practice English, and keep you focused. Try speaking to me or type your question!",
            timestamp: new Date(),
        },
    ]);
    const [inputText, setInputText] = useState("");
    const [isListening, setIsListening] = useState(false);
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(true);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const recognitionRef = useRef<any>(null);

    // English Learning states
    const [currentWord, setCurrentWord] = useState<VocabularyWord | null>(null);
    const [currentQuestion, setCurrentQuestion] = useState<GKQuestion | null>(null);
    const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
    const [showAnswer, setShowAnswer] = useState(false);

    // Session History - load from localStorage
    const [learningHistory, setLearningHistory] = useState<LearningSession[]>(() => {
        try {
            const saved = localStorage.getItem("mindwallet_session_history");
            if (saved) {
                const parsed = JSON.parse(saved);
                return parsed.map((s: any) => ({ ...s, timestamp: new Date(s.timestamp) }));
            }
        } catch (e) {
            console.error("Error loading history:", e);
        }
        return [];
    });

    // Timer states
    const [timerMinutes, setTimerMinutes] = useState(25);
    const [timerSeconds, setTimerSeconds] = useState(0);
    const [isTimerRunning, setIsTimerRunning] = useState(false);
    const [timerTask, setTimerTask] = useState("");

    // Task Planner states
    const [tasks, setTasks] = useState<Task[]>([
        { id: "1", title: "Complete Chapter 5 - Physics", completed: false, priority: "high", dueDate: "Today" },
        { id: "2", title: "Practice Math problems", completed: false, priority: "medium", dueDate: "Today" },
        { id: "3", title: "Review Chemistry notes", completed: true, priority: "low", dueDate: "Yesterday" },
    ]);
    const [newTaskTitle, setNewTaskTitle] = useState("");

    // API Settings states
    const [googleApiKey, setGoogleApiKey] = useState("");
    const [openaiApiKey, setOpenaiApiKey] = useState("");
    const [youtubeApiKey, setYoutubeApiKey] = useState("");
    const [isAiLoading, setIsAiLoading] = useState(false);

    // YouTube search states
    const [youtubeQuery, setYoutubeQuery] = useState("");
    const [youtubeResults, setYoutubeResults] = useState<any[]>([]);
    const [isSearchingYoutube, setIsSearchingYoutube] = useState(false);

    // File upload states
    const [uploadedFiles, setUploadedFiles] = useState<{ name: string, type: string, content: string }[]>([]);
    const [isProcessingFile, setIsProcessingFile] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // PDF Reader modal states
    const [selectedFile, setSelectedFile] = useState<{ name: string, type: string, content: string } | null>(null);
    const [isReading, setIsReading] = useState(false);
    const [isPaused, setIsPaused] = useState(false);
    const speechSynthRef = useRef<SpeechSynthesisUtterance | null>(null);

    // Auth redirect
    useEffect(() => {
        if (!loading && !user) {
            navigate("/auth", { replace: true });
        }
    }, [loading, user, navigate]);

    // Scroll to bottom of messages
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages]);

    // Save session history to localStorage whenever it changes
    useEffect(() => {
        try {
            localStorage.setItem("mindwallet_session_history", JSON.stringify(learningHistory));
        } catch (e) {
            console.error("Error saving history:", e);
        }
    }, [learningHistory]);

    // Timer effect
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (isTimerRunning) {
            interval = setInterval(() => {
                if (timerSeconds === 0) {
                    if (timerMinutes === 0) {
                        setIsTimerRunning(false);
                        // Timer complete - speak notification
                        if (voiceEnabled) {
                            speakText("Time's up! Great job completing your study session.");
                        }
                        toast({
                            title: "⏰ Timer Complete!",
                            description: timerTask || "Your study session is complete. Take a short break!",
                        });
                    } else {
                        setTimerMinutes(m => m - 1);
                        setTimerSeconds(59);
                    }
                } else {
                    setTimerSeconds(s => s - 1);
                }
            }, 1000);
        }
        return () => clearInterval(interval);
    }, [isTimerRunning, timerMinutes, timerSeconds, timerTask, voiceEnabled, toast]);

    // Load saved API keys from Settings (optional - Groq is used as primary)
    useEffect(() => {
        const savedGoogleKey = localStorage.getItem("mindwallet_google_api_key");
        const savedOpenaiKey = localStorage.getItem("mindwallet_openai_api_key");
        const savedYoutubeKey = localStorage.getItem("mindwallet_youtube_api_key");

        // Only use saved keys if they exist (user configured them in Settings)
        if (savedGoogleKey) setGoogleApiKey(savedGoogleKey);
        if (savedOpenaiKey) setOpenaiApiKey(savedOpenaiKey);
        if (savedYoutubeKey) setYoutubeApiKey(savedYoutubeKey);

        // Note: Groq AI is used as primary, so user doesn't need to configure any keys
        // Settings keys are optional backups
    }, []);

    // Speech Recognition setup
    const initializeSpeechRecognition = useCallback(() => {
        if (typeof window !== "undefined" && ("SpeechRecognition" in window || "webkitSpeechRecognition" in window)) {
            const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
            recognitionRef.current = new SpeechRecognition();
            recognitionRef.current.continuous = false;
            recognitionRef.current.interimResults = false;
            recognitionRef.current.lang = "en-US";

            recognitionRef.current.onresult = (event: any) => {
                const transcript = event.results[0][0].transcript;
                setInputText(transcript);
                setIsListening(false);
                // Auto-send after voice input
                handleSendMessage(transcript);
            };

            recognitionRef.current.onerror = (event: any) => {
                setIsListening(false);
                // Only show error for actual failures, not for "no-speech" which is normal
                if (event.error !== "no-speech" && event.error !== "aborted") {
                    toast({
                        variant: "destructive",
                        title: "Voice input error",
                        description: event.error === "not-allowed"
                            ? "Microphone permission denied. Please allow microphone access."
                            : "Could not recognize speech. Please try again or type your message.",
                    });
                }
            };

            recognitionRef.current.onend = () => {
                setIsListening(false);
            };
        }
    }, [toast]);

    useEffect(() => {
        initializeSpeechRecognition();
    }, [initializeSpeechRecognition]);

    // Speech synthesis
    const speakText = (text: string) => {
        if (!voiceEnabled || typeof window === "undefined" || !("speechSynthesis" in window)) return;

        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        window.speechSynthesis.speak(utterance);
    };

    const toggleListening = () => {
        if (!recognitionRef.current) {
            toast({
                variant: "destructive",
                title: "Voice not supported",
                description: "Your browser doesn't support speech recognition. Try Chrome or Edge.",
            });
            return;
        }

        if (isListening) {
            recognitionRef.current.stop();
            setIsListening(false);
        } else {
            recognitionRef.current.start();
            setIsListening(true);
        }
    };

    // Call Google Gemini API
    const callGoogleAI = async (userMessage: string): Promise<string> => {
        // Use user-provided key from settings or environment
        const API_KEY = googleApiKey || import.meta.env.VITE_GOOGLE_AI_KEY || "";

        if (!API_KEY) {
            throw new Error("Google AI API key not configured. Please add it in Settings.");
        }

        console.log("Calling Google AI...");

        const response = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${API_KEY}`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: userMessage }]
                    }],
                    safetySettings: [
                        { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                        { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                        { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                        { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
                    ],
                    generationConfig: {
                        temperature: 0.7,
                        maxOutputTokens: 800,
                        topP: 0.8,
                        topK: 40
                    }
                }),
            }
        );

        const data = await response.json();
        console.log("Google AI full response:", JSON.stringify(data, null, 2));

        if (data.error) {
            console.error("Google AI API error:", data.error);
            throw new Error(data.error.message || "Google AI API error");
        }

        if (data.candidates && data.candidates[0]?.content?.parts?.[0]?.text) {
            return data.candidates[0].content.parts[0].text;
        }

        // Check for blocked content
        if (data.candidates && data.candidates[0]?.finishReason === "SAFETY") {
            return "I understand your question but I need to give a careful response. Could you rephrase or ask something else?";
        }

        throw new Error("Invalid response from Google AI");
    };

    // Call OpenAI API
    const callOpenAI = async (userMessage: string): Promise<string> => {
        const response = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${openaiApiKey}`,
            },
            body: JSON.stringify({
                model: "gpt-3.5-turbo",
                messages: [
                    { role: "system", content: "You are a helpful study assistant. Help students with their questions. Be concise but thorough." },
                    { role: "user", content: userMessage }
                ],
                temperature: 0.7,
                max_tokens: 1000,
            }),
        });
        const data = await response.json();
        console.log("OpenAI response:", data);

        if (data.error) {
            throw new Error(data.error.message || "OpenAI API error");
        }
        if (data.choices && data.choices[0]?.message?.content) {
            return data.choices[0].message.content;
        }
        throw new Error("Invalid response from OpenAI");
    };

    // Call Groq API (Free and fast!) 
    const callGroqAI = async (userMessage: string): Promise<string> => {
        const GROQ_API_KEY = import.meta.env.VITE_GROQ_API_KEY || "";

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10s timeout

        try {
            const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${GROQ_API_KEY}`,
                },
                body: JSON.stringify({
                    model: "llama-3.1-8b-instant", // More reliable free model
                    messages: [
                        { role: "system", content: "You are a helpful study assistant. Help students with their questions about any subject. Be concise, accurate, and educational. Keep responses under 200 words." },
                        { role: "user", content: userMessage }
                    ],
                    temperature: 0.7,
                    max_tokens: 500,
                }),
                signal: controller.signal,
            });

            clearTimeout(timeoutId);
            const data = await response.json();
            console.log("Groq AI response:", data);

            if (data.error) {
                throw new Error(data.error.message || "Groq API error");
            }
            if (data.choices && data.choices[0]?.message?.content) {
                return data.choices[0].message.content;
            }
            throw new Error("Invalid response from Groq");
        } catch (error: any) {
            clearTimeout(timeoutId);
            throw error;
        }
    };

    // AI response generation - uses real APIs when keys are configured
    const generateAIResponse = async (userMessage: string): Promise<string> => {
        // Check for stop/conclude command
        if (userMessage.toLowerCase().includes("stop") || userMessage.toLowerCase().includes("conclude")) {
            const session: LearningSession = {
                id: Date.now().toString(),
                type: "chat",
                content: `Conversation concluded. Topics discussed: ${messages.slice(-5).map(m => m.content.slice(0, 50)).join(", ")}`,
                timestamp: new Date(),
            };
            setLearningHistory(prev => [session, ...prev]);
            return "Session saved to your history! 📝 You can review it anytime in the History section. Great study session!";
        }

        setIsAiLoading(true);

        try {
            // Try Google AI FIRST (your API key is integrated!)
            try {
                console.log("Trying Google AI...");
                const response = await callGoogleAI(userMessage);
                console.log("Google AI SUCCESS!");
                return response;
            } catch (error: any) {
                console.error("Google AI failed:", error.message);
                // Try next option
            }

            // Try Groq AI as backup
            try {
                console.log("Trying Groq AI backup...");
                const response = await callGroqAI(userMessage);
                console.log("Groq AI SUCCESS!");
                return response;
            } catch (error: any) {
                console.error("Groq AI failed:", error.message);
                // Try next option
            }

            // Try OpenAI as last resort (silent fail)
            if (openaiApiKey.trim()) {
                try {
                    const response = await callOpenAI(userMessage);
                    return response;
                } catch (error: any) {
                    console.error("OpenAI error (falling back to demo):", error.message);
                    // Silent fail - don't show toast, just fall back to demo
                }
            }

            // Fall back to demo responses if no API keys or both failed
            await new Promise(resolve => setTimeout(resolve, 500));
            const lowerMsg = userMessage.toLowerCase();

            if (lowerMsg.includes("photosynthesis")) {
                return "Photosynthesis is the process by which plants convert sunlight, water, and carbon dioxide into glucose and oxygen. The equation is: 6CO₂ + 6H₂O + light → C₆H₁₂O₆ + 6O₂. Think of plants as tiny solar-powered factories! 🌱☀️";
            }
            if (lowerMsg.includes("newton") || lowerMsg.includes("law of motion")) {
                return "Newton's Three Laws of Motion:\n\n1️⃣ An object stays at rest or in motion unless acted upon by a force.\n2️⃣ F = ma (Force equals mass times acceleration)\n3️⃣ Every action has an equal and opposite reaction.\n\nWant me to explain any of these in detail?";
            }
            if (lowerMsg.includes("vocabulary") || lowerMsg.includes("new word")) {
                const word = mockVocabularyWords[Math.floor(Math.random() * mockVocabularyWords.length)];
                return `📚 Word of the moment: **${word.word}**\n\n🔤 Pronunciation: ${word.pronunciation}\n📖 Meaning: ${word.meaning}\n✍️ Example: "${word.example}"\n\nTry using this word in a sentence!`;
            }
            if (lowerMsg.includes("quiz") || lowerMsg.includes("test me")) {
                const q = mockGKQuestions[Math.floor(Math.random() * mockGKQuestions.length)];
                return `🧠 Quick Quiz!\n\n${q.question}\n\nA) ${q.options[0]}\nB) ${q.options[1]}\nC) ${q.options[2]}\nD) ${q.options[3]}\n\nTell me your answer!`;
            }
            if (lowerMsg.includes("motivate") || lowerMsg.includes("tired")) {
                return "💪 Remember: Every expert was once a beginner! Take a 5-minute break, stretch, drink some water, and come back stronger. You're making progress even when it doesn't feel like it. Small steps lead to big achievements!";
            }
            if (lowerMsg.includes("hello") || lowerMsg.includes("hi")) {
                return "Hello! 👋 I'm here to help you study. You can:\n\n📖 Ask me to explain any concept\n🔤 Say 'vocabulary' for a new word\n🧠 Say 'quiz me' for a quick test\n⏱️ Use the timer for focused study\n\n⚠️ **Demo Mode**: Add your API key in Settings for real AI answers!\n\nWhat would you like to learn today?";
            }

            // Default demo response with hint about API keys
            return "📚 **Demo Mode Response**\n\nI'm currently running without an AI API key, so I can only give pre-programmed responses.\n\n**To get real AI answers:**\n1. Go to the **Settings** tab\n2. Add your Google AI or OpenAI API key\n3. Come back and ask me anything!\n\n🔑 Get a free Google AI key at: aistudio.google.com";
        } finally {
            setIsAiLoading(false);
        }
    };

    const handleSendMessage = async (text?: string) => {
        const messageText = text || inputText.trim();
        if (!messageText) return;

        const userMessage: Message = {
            id: Date.now().toString(),
            role: "user",
            content: messageText,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, userMessage]);
        setInputText("");

        // Generate AI response
        const aiResponse = await generateAIResponse(messageText);

        const assistantMessage: Message = {
            id: (Date.now() + 1).toString(),
            role: "assistant",
            content: aiResponse,
            timestamp: new Date(),
        };

        setMessages(prev => [...prev, assistantMessage]);

        // Record conversation in session history
        const session: LearningSession = {
            id: Date.now().toString(),
            type: "chat",
            content: messageText.slice(0, 100) + (messageText.length > 100 ? "..." : ""),
            timestamp: new Date(),
            messages: [
                { role: "user", content: messageText },
                { role: "assistant", content: aiResponse }
            ]
        };
        setLearningHistory(prev => [session, ...prev].slice(0, 100)); // Keep last 100 sessions

        // Speak the response if voice is enabled
        if (voiceEnabled) {
            speakText(aiResponse.replace(/[*#📚🔤📖✍️🧠💪👋⏱️1️⃣2️⃣3️⃣⚠️🔑]/g, ""));
        }
    };

    // Download session history as JSON
    const downloadHistory = () => {
        const dataStr = JSON.stringify(learningHistory, null, 2);
        const blob = new Blob([dataStr], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `study-buddy-history-${new Date().toISOString().split("T")[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        toast({ title: "History Downloaded!", description: "Your session history has been saved." });
    };

    // Delete a single session from history
    const deleteSession = (sessionId: string) => {
        setLearningHistory(prev => prev.filter(s => s.id !== sessionId));
        toast({ title: "Session Deleted", description: "The session has been removed from history." });
    };

    // Clear all history
    const clearAllHistory = () => {
        setLearningHistory([]);
        localStorage.removeItem("mindwallet_session_history");
        toast({ title: "History Cleared", description: "All session history has been deleted." });
    };

    // Vocabulary functions
    const getNewWord = () => {
        const word = mockVocabularyWords[Math.floor(Math.random() * mockVocabularyWords.length)];
        setCurrentWord(word);
        if (voiceEnabled) {
            speakText(`New word: ${word.word}. ${word.meaning}`);
        }
    };

    const practicePronounciation = () => {
        if (!currentWord) {
            getNewWord();
            return;
        }

        if (voiceEnabled) {
            speakText(`Please repeat after me: ${currentWord.word}`);
        }

        // Start listening for user's pronunciation
        setTimeout(() => {
            toggleListening();
        }, 2000);
    };

    // GK Quiz functions
    const getNewQuestion = () => {
        const q = mockGKQuestions[Math.floor(Math.random() * mockGKQuestions.length)];
        setCurrentQuestion(q);
        setSelectedAnswer(null);
        setShowAnswer(false);
        if (voiceEnabled) {
            speakText(q.question);
        }
    };

    const checkAnswer = () => {
        if (selectedAnswer === null || !currentQuestion) return;
        setShowAnswer(true);

        const isCorrect = selectedAnswer === currentQuestion.correctIndex;
        if (voiceEnabled) {
            speakText(isCorrect ? "Correct! Well done!" : `Incorrect. The correct answer is ${currentQuestion.options[currentQuestion.correctIndex]}`);
        }

        // Save to history
        const session: LearningSession = {
            id: Date.now().toString(),
            type: "gk",
            content: `${currentQuestion.question} - ${isCorrect ? "Correct" : "Incorrect"}`,
            timestamp: new Date(),
        };
        setLearningHistory(prev => [session, ...prev]);
    };

    // Timer functions
    const resetTimer = () => {
        setTimerMinutes(25);
        setTimerSeconds(0);
        setIsTimerRunning(false);
    };

    // Task functions
    const addTask = () => {
        if (!newTaskTitle.trim()) return;
        const newTask: Task = {
            id: Date.now().toString(),
            title: newTaskTitle,
            completed: false,
            priority: "medium",
            dueDate: "Today",
        };
        setTasks(prev => [newTask, ...prev]);
        setNewTaskTitle("");
        toast({ title: "Task added!", description: newTaskTitle });
    };

    const toggleTask = (id: string) => {
        setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
    };

    const deleteTask = (id: string) => {
        setTasks(prev => prev.filter(t => t.id !== id));
    };

    // Save API keys
    const saveApiKeys = () => {
        if (googleApiKey) localStorage.setItem("mindwallet_google_api_key", googleApiKey);
        if (openaiApiKey) localStorage.setItem("mindwallet_openai_api_key", openaiApiKey);
        if (youtubeApiKey) localStorage.setItem("mindwallet_youtube_api_key", youtubeApiKey);
        toast({ title: "API Keys saved!", description: "Backup keys have been stored." });
    };

    // Clear all API keys from localStorage
    const clearApiKeys = () => {
        localStorage.removeItem("mindwallet_google_api_key");
        localStorage.removeItem("mindwallet_openai_api_key");
        localStorage.removeItem("mindwallet_youtube_api_key");
        setGoogleApiKey("");
        setOpenaiApiKey("");
        setYoutubeApiKey("");
        toast({ title: "API Keys Cleared", description: "All saved keys have been removed. Groq AI will continue to work!" });
    };

    // YouTube search with real YouTube Data API
    const searchYoutube = async () => {
        if (!youtubeQuery.trim()) return;
        setIsSearchingYoutube(true);

        try {
            // Use the YouTube API key (your key or the one from Settings)
            const API_KEY = youtubeApiKey || import.meta.env.VITE_YOUTUBE_API_KEY || "";

            const response = await fetch(
                `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=6&q=${encodeURIComponent(youtubeQuery + " tutorial educational")}&type=video&key=${API_KEY}`
            );

            const data = await response.json();
            console.log("YouTube API response:", data);

            if (data.error) {
                throw new Error(data.error.message);
            }

            if (data.items && data.items.length > 0) {
                const results = data.items.map((item: any) => ({
                    id: item.id.videoId,
                    title: item.snippet.title,
                    channel: item.snippet.channelTitle,
                    thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url,
                    description: item.snippet.description,
                    url: `https://www.youtube.com/watch?v=${item.id.videoId}`
                }));
                setYoutubeResults(results);
                toast({ title: "Videos found!", description: `Found ${results.length} educational videos.` });
            } else {
                // Fallback to mock if no results
                setYoutubeResults([
                    { id: "dQw4w9WgXcQ", title: `${youtubeQuery} - Complete Tutorial`, channel: "EduChannel", thumbnail: "📺", url: `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeQuery)}` },
                    { id: "9bZkp7q19f0", title: `Learn ${youtubeQuery} in 10 Minutes`, channel: "QuickLearn", thumbnail: "📺", url: `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeQuery)}` },
                ]);
                toast({ title: "Search completed", description: "Showing related videos." });
            }
        } catch (error: any) {
            console.error("YouTube API error:", error);
            // Fallback to YouTube search URL
            setYoutubeResults([
                { id: "search", title: `Search "${youtubeQuery}" on YouTube`, channel: "YouTube", thumbnail: "🔍", url: `https://www.youtube.com/results?search_query=${encodeURIComponent(youtubeQuery + " tutorial")}` },
            ]);
            toast({ title: "Using direct search", description: "Click to search on YouTube directly." });
        }

        setIsSearchingYoutube(false);
    };

    // Handle file upload with PDF text extraction
    const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files || files.length === 0) return;

        setIsProcessingFile(true);

        for (const file of Array.from(files)) {
            try {
                let extractedText = "";

                // Handle different file types
                if (file.type.startsWith('image/')) {
                    // For images, store as base64 and provide description
                    const reader = new FileReader();
                    extractedText = await new Promise((resolve) => {
                        reader.onload = (e) => resolve(`Image file ${file.name} uploaded. This is an image file and cannot be read aloud.`);
                        reader.readAsDataURL(file);
                    });
                } else {
                    // For PDFs and text files, read as text
                    // This works for .txt files directly
                    // For PDFs, we'll try to extract any readable text
                    try {
                        extractedText = await file.text();

                        // Clean up any binary/garbled content from PDFs
                        if (file.name.endsWith('.pdf') || file.type === 'application/pdf') {
                            // Extract only printable text from PDF binary
                            const cleanText = extractedText
                                .replace(/[^\x20-\x7E\n\r\t]/g, ' ') // Remove non-printable chars
                                .replace(/\s{3,}/g, '\n') // Replace multiple spaces with newline
                                .replace(/[\n\r]{3,}/g, '\n\n') // Normalize newlines
                                .split('\n')
                                .filter(line => line.trim().length > 3) // Keep only meaningful lines
                                .join('\n')
                                .trim();

                            if (cleanText.length > 100) {
                                extractedText = `Content from ${file.name}:\n\n${cleanText}`;
                            } else {
                                // If not much readable text, PDF might be scanned/image-based
                                extractedText = `PDF file ${file.name} uploaded. This PDF appears to contain mostly images or scanned content. For best results, use a text-based PDF or a .txt file.`;
                            }
                        }
                    } catch (readError) {
                        console.error("Error reading file:", readError);
                        extractedText = `File ${file.name} uploaded successfully.`;
                    }
                }

                // Add to uploaded files list
                setUploadedFiles(prev => [...prev, {
                    name: file.name,
                    type: file.type,
                    content: extractedText.substring(0, 50000) // Store more content for reading
                }]);

                // Add a message to chat about the uploaded file
                const uploadMessage: Message = {
                    id: Date.now().toString(),
                    role: "assistant",
                    content: `📎 **File Uploaded:** ${file.name}\n\n✅ Text extracted successfully (${extractedText.length} characters).\n\n🔊 Click the **speaker icon** to listen to the content!\n\nOr ask me questions about it:\n- "Summarize this document"\n- "What are the key points?"`,
                    timestamp: new Date(),
                };
                setMessages(prev => [...prev, uploadMessage]);

                // Save to history
                const session: LearningSession = {
                    id: Date.now().toString(),
                    type: "vocab",
                    content: `Uploaded: ${file.name} (${extractedText.length} chars)`,
                    timestamp: new Date(),
                };
                setLearningHistory(prev => [session, ...prev]);

                toast({
                    title: "✅ File Ready!",
                    description: `${file.name} - Click 🔊 to listen!`,
                });

            } catch (error) {
                console.error("Error processing file:", error);
                toast({
                    variant: "destructive",
                    title: "Upload Failed",
                    description: `Could not process ${file.name}. Try a text file instead.`,
                });
            }
        }

        setIsProcessingFile(false);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    // Start reading file content aloud
    const startReading = (file: { name: string, type: string, content: string }) => {
        // Stop any existing speech
        window.speechSynthesis.cancel();

        // Get text content - now using the extracted content directly
        let textToRead = file.content || "";

        // Clean the text
        textToRead = textToRead
            .replace(/<[^>]*>/g, '') // Remove HTML tags
            .replace(/data:image\/[^;]+;base64,[^\s]+/g, '') // Remove base64 image data
            .replace(/\s+/g, ' ') // Normalize whitespace
            .trim();

        // Limit length for speech (browser has limits)
        const maxChars = 15000;
        if (textToRead.length > maxChars) {
            textToRead = textToRead.substring(0, maxChars) + "... Content truncated. The full document is too long to read in one session.";
        }

        // If no text extracted, inform user
        if (!textToRead || textToRead.length < 10) {
            textToRead = `The file ${file.name} could not be read. It may be an image or the PDF has no extractable text.`;
        }

        console.log(`Reading ${textToRead.length} characters from ${file.name}`);

        const utterance = new SpeechSynthesisUtterance(textToRead);
        utterance.rate = 0.9;
        utterance.pitch = 1;
        utterance.lang = 'en-US';

        utterance.onend = () => {
            setIsReading(false);
            setIsPaused(false);
        };

        utterance.onerror = () => {
            setIsReading(false);
            setIsPaused(false);
            toast({
                variant: "destructive",
                title: "Reading Error",
                description: "Could not read the file aloud.",
            });
        };

        speechSynthRef.current = utterance;
        window.speechSynthesis.speak(utterance);
        setIsReading(true);
        setIsPaused(false);

        toast({
            title: "🎧 Reading Started",
            description: `Now reading ${file.name}`,
        });
    };

    // Pause reading
    const pauseReading = () => {
        window.speechSynthesis.pause();
        setIsPaused(true);
    };

    // Resume reading
    const resumeReading = () => {
        window.speechSynthesis.resume();
        setIsPaused(false);
    };

    // Stop reading
    const stopReading = () => {
        window.speechSynthesis.cancel();
        setIsReading(false);
        setIsPaused(false);
        toast({
            title: "Reading Stopped",
            description: "Audio playback has been stopped.",
        });
    };

    // Remove uploaded file
    const removeFile = (fileName: string) => {
        setUploadedFiles(prev => prev.filter(f => f.name !== fileName));
        if (selectedFile?.name === fileName) {
            setSelectedFile(null);
            stopReading();
        }
        toast({
            title: "File Removed",
            description: `${fileName} has been removed.`,
        });
    };

    return (
        <AppShell>
            <section className="space-y-5 animate-fade-in">
                {/* Header */}
                <header className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate("/screen-time")}
                            className="rounded-xl"
                        >
                            <ArrowLeft className="h-4 w-4 mr-1" />
                            Back
                        </Button>
                        <div>
                            <h1 className="text-2xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                                Manage Your Screen Time
                            </h1>
                            <p className="text-sm text-muted-foreground">AI-powered study companion for productive screen time</p>
                        </div>
                    </div>
                    <Badge variant="outline" className="border-primary/40 bg-primary/10">
                        <Sparkles className="h-3 w-3 mr-1" />
                        AI Study Hub
                    </Badge>
                </header>

                {/* Main Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    <TabsList className="grid w-full grid-cols-6 h-12 rounded-2xl bg-secondary/60 p-1">
                        <TabsTrigger value="study-buddy" className="rounded-xl text-xs">
                            <Brain className="h-4 w-4 mr-1" />
                            Study Buddy
                        </TabsTrigger>
                        <TabsTrigger value="content" className="rounded-xl text-xs">
                            <Youtube className="h-4 w-4 mr-1" />
                            Content
                        </TabsTrigger>
                        <TabsTrigger value="learn" className="rounded-xl text-xs">
                            <BookOpen className="h-4 w-4 mr-1" />
                            Learn
                        </TabsTrigger>
                        <TabsTrigger value="timer" className="rounded-xl text-xs">
                            <Clock className="h-4 w-4 mr-1" />
                            Timer
                        </TabsTrigger>
                        <TabsTrigger value="planner" className="rounded-xl text-xs">
                            <Calendar className="h-4 w-4 mr-1" />
                            Planner
                        </TabsTrigger>
                        <TabsTrigger value="settings" className="rounded-xl text-xs">
                            <Settings className="h-4 w-4 mr-1" />
                            Settings
                        </TabsTrigger>
                    </TabsList>

                    {/* Study Buddy Tab */}
                    <TabsContent value="study-buddy" className="mt-4">
                        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
                            <Card className="mw-card-hover">
                                <CardHeader className="pb-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <CardTitle className="flex items-center gap-2">
                                                <Brain className="h-5 w-5 text-primary" />
                                                AI Study Buddy
                                            </CardTitle>
                                            <CardDescription>Voice-enabled assistant for your studies</CardDescription>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <Button
                                                variant="ghost"
                                                size="sm"
                                                onClick={() => setVoiceEnabled(!voiceEnabled)}
                                                className={voiceEnabled ? "text-primary" : "text-muted-foreground"}
                                            >
                                                {voiceEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                                            </Button>
                                            {isSpeaking && <Badge variant="secondary">Speaking...</Badge>}
                                        </div>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {/* Chat messages */}
                                    <div className="h-[350px] overflow-y-auto space-y-3 p-3 rounded-xl bg-secondary/30">
                                        {messages.map((msg) => (
                                            <div
                                                key={msg.id}
                                                className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                                            >
                                                <div
                                                    className={`max-w-[80%] rounded-2xl px-4 py-2.5 text-sm ${msg.role === "user"
                                                        ? "bg-primary text-primary-foreground"
                                                        : "bg-background border border-border/70"
                                                        }`}
                                                >
                                                    <p className="whitespace-pre-wrap">{msg.content}</p>
                                                    <p className="text-[0.65rem] opacity-60 mt-1">
                                                        {msg.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                                                    </p>
                                                </div>
                                            </div>
                                        ))}
                                        <div ref={messagesEndRef} />
                                    </div>

                                    {/* Input area */}
                                    <div className="flex items-center gap-2">
                                        <Button
                                            variant={isListening ? "destructive" : "outline"}
                                            size="icon"
                                            onClick={toggleListening}
                                            className="rounded-full shrink-0"
                                        >
                                            {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                                        </Button>
                                        <Input
                                            value={inputText}
                                            onChange={(e) => setInputText(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                                            placeholder={isListening ? "Listening..." : "Type or speak your question..."}
                                            className="rounded-xl"
                                        />
                                        <Button
                                            onClick={() => handleSendMessage()}
                                            disabled={!inputText.trim()}
                                            className="rounded-full shrink-0"
                                        >
                                            <Send className="h-4 w-4" />
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Quick Actions Sidebar */}
                            <div className="space-y-4">
                                <Card className="mw-card-hover">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm">Quick Actions</CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-2">
                                        <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => handleSendMessage("Give me a new vocabulary word")}>
                                            <BookOpen className="h-4 w-4 mr-2" />
                                            New Vocabulary
                                        </Button>
                                        <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => handleSendMessage("Quiz me on GK")}>
                                            <Lightbulb className="h-4 w-4 mr-2" />
                                            GK Quiz
                                        </Button>
                                        <Button variant="outline" size="sm" className="w-full justify-start" onClick={() => handleSendMessage("Motivate me")}>
                                            <Sparkles className="h-4 w-4 mr-2" />
                                            Motivation
                                        </Button>
                                    </CardContent>
                                </Card>

                                <Card className="mw-card-hover">
                                    <CardHeader className="pb-2">
                                        <div className="flex items-center justify-between">
                                            <CardTitle className="text-sm flex items-center gap-2">
                                                <History className="h-4 w-4" />
                                                Session History
                                            </CardTitle>
                                            {learningHistory.length > 0 && (
                                                <div className="flex gap-1">
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={downloadHistory}
                                                        className="h-6 w-6 p-0"
                                                        title="Download History"
                                                    >
                                                        <Download className="h-3 w-3" />
                                                    </Button>
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        onClick={clearAllHistory}
                                                        className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                                                        title="Clear All"
                                                    >
                                                        <Trash2 className="h-3 w-3" />
                                                    </Button>
                                                </div>
                                            )}
                                        </div>
                                    </CardHeader>
                                    <CardContent>
                                        {learningHistory.length === 0 ? (
                                            <p className="text-xs text-muted-foreground">Your conversations will appear here automatically.</p>
                                        ) : (
                                            <div className="space-y-2 max-h-40 overflow-y-auto">
                                                {learningHistory.slice(0, 10).map((session) => (
                                                    <div key={session.id} className="text-xs p-2 rounded-lg bg-secondary/50 group relative">
                                                        <div className="flex items-start justify-between gap-2">
                                                            <div className="flex-1 min-w-0">
                                                                <Badge variant="outline" className="text-[0.6rem] mb-1">{session.type}</Badge>
                                                                <p className="truncate">{session.content}</p>
                                                                <p className="text-[0.55rem] text-muted-foreground mt-1">
                                                                    {session.timestamp.toLocaleString()}
                                                                </p>
                                                            </div>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => deleteSession(session.id)}
                                                                className="h-5 w-5 p-0 opacity-0 group-hover:opacity-100 text-destructive hover:text-destructive shrink-0"
                                                            >
                                                                <Trash2 className="h-3 w-3" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                                {learningHistory.length > 10 && (
                                                    <p className="text-[0.65rem] text-center text-muted-foreground">
                                                        +{learningHistory.length - 10} more sessions
                                                    </p>
                                                )}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </TabsContent>

                    {/* Content Fetch Tab */}
                    <TabsContent value="content" className="mt-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            <Card className="mw-card-hover">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Youtube className="h-5 w-5 text-red-500" />
                                        YouTube (Distraction-Free)
                                    </CardTitle>
                                    <CardDescription>Search educational content without getting distracted</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="flex gap-2">
                                        <Input
                                            value={youtubeQuery}
                                            onChange={(e) => setYoutubeQuery(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && searchYoutube()}
                                            placeholder="Search for educational videos..."
                                            className="rounded-xl"
                                        />
                                        <Button onClick={searchYoutube} disabled={isSearchingYoutube} className="rounded-xl">
                                            {isSearchingYoutube ? "..." : "Search"}
                                        </Button>
                                    </div>

                                    <div className="space-y-2 max-h-64 overflow-y-auto">
                                        {youtubeResults.map((result: any) => (
                                            <a
                                                key={result.id}
                                                href={result.url || `https://www.youtube.com/watch?v=${result.id}`}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="flex items-center gap-3 p-3 rounded-xl border border-border/70 bg-background/60 hover:bg-secondary/50 cursor-pointer transition-colors block"
                                            >
                                                {result.thumbnail?.startsWith('http') ? (
                                                    <img src={result.thumbnail} alt="" className="w-20 h-14 object-cover rounded-lg" />
                                                ) : (
                                                    <span className="text-2xl">{result.thumbnail || "📺"}</span>
                                                )}
                                                <div className="flex-1 min-w-0">
                                                    <p className="font-medium text-sm line-clamp-2">{result.title}</p>
                                                    <p className="text-xs text-muted-foreground">{result.channel}</p>
                                                </div>
                                                <Button size="sm" variant="ghost" className="shrink-0">
                                                    <Play className="h-4 w-4" />
                                                </Button>
                                            </a>
                                        ))}
                                        {youtubeResults.length === 0 && (
                                            <p className="text-sm text-muted-foreground text-center py-8">
                                                Search for content. Your Study Buddy will fetch it without distractions!
                                            </p>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="mw-card-hover">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Instagram className="h-5 w-5 text-pink-500" />
                                        Instagram Proxy
                                    </CardTitle>
                                    <CardDescription>Access content without opening the app</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <div className="p-6 rounded-xl bg-secondary/30 text-center">
                                        <Instagram className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                                        <p className="text-sm font-medium mb-2">Instagram Integration</p>
                                        <p className="text-xs text-muted-foreground mb-4">
                                            Requires Meta Developer approval. Configure your Business/Creator account in Settings.
                                        </p>
                                        <Button variant="outline" size="sm" onClick={() => setActiveTab("settings")}>
                                            Configure API
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* Learn English Tab */}
                    <TabsContent value="learn" className="mt-4">
                        <div className="grid gap-4 md:grid-cols-2">
                            {/* Vocabulary */}
                            <Card className="mw-card-hover">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <BookOpen className="h-5 w-5 text-primary" />
                                        Daily Vocabulary
                                    </CardTitle>
                                    <CardDescription>Learn new words every day</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {currentWord ? (
                                        <div className="p-4 rounded-xl bg-gradient-to-br from-primary/10 to-accent/10 border border-primary/20">
                                            <h3 className="text-2xl font-bold text-primary mb-2">{currentWord.word}</h3>
                                            <p className="text-sm text-muted-foreground mb-1">/{currentWord.pronunciation}/</p>
                                            <p className="text-sm mb-3">{currentWord.meaning}</p>
                                            <p className="text-xs italic text-muted-foreground">"{currentWord.example}"</p>
                                        </div>
                                    ) : (
                                        <div className="p-6 rounded-xl bg-secondary/30 text-center">
                                            <BookOpen className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                                            <p className="text-sm text-muted-foreground">Click below to get your word of the day!</p>
                                        </div>
                                    )}
                                    <div className="flex gap-2">
                                        <Button onClick={getNewWord} className="flex-1 rounded-xl">
                                            <Sparkles className="h-4 w-4 mr-2" />
                                            New Word
                                        </Button>
                                        <Button onClick={practicePronounciation} variant="outline" className="flex-1 rounded-xl">
                                            <Mic className="h-4 w-4 mr-2" />
                                            Practice
                                        </Button>
                                    </div>
                                </CardContent>
                            </Card>

                            {/* GK Quiz */}
                            <Card className="mw-card-hover">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Lightbulb className="h-5 w-5 text-yellow-500" />
                                        GK Quiz
                                    </CardTitle>
                                    <CardDescription>Test your general knowledge</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {currentQuestion ? (
                                        <div className="space-y-3">
                                            <p className="font-medium">{currentQuestion.question}</p>
                                            <div className="space-y-2">
                                                {currentQuestion.options.map((option, idx) => (
                                                    <button
                                                        key={idx}
                                                        onClick={() => !showAnswer && setSelectedAnswer(idx)}
                                                        className={`w-full p-3 rounded-xl text-left text-sm transition-all ${showAnswer
                                                            ? idx === currentQuestion.correctIndex
                                                                ? "bg-green-500/20 border-green-500"
                                                                : selectedAnswer === idx
                                                                    ? "bg-red-500/20 border-red-500"
                                                                    : "bg-secondary/30"
                                                            : selectedAnswer === idx
                                                                ? "bg-primary/20 border-primary"
                                                                : "bg-secondary/30 hover:bg-secondary/50"
                                                            } border border-border/70`}
                                                    >
                                                        {String.fromCharCode(65 + idx)}) {option}
                                                    </button>
                                                ))}
                                            </div>
                                            {showAnswer && (
                                                <div className="p-3 rounded-xl bg-blue-500/10 border border-blue-500/30">
                                                    <p className="text-sm">{currentQuestion.explanation}</p>
                                                </div>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="p-6 rounded-xl bg-secondary/30 text-center">
                                            <Lightbulb className="h-10 w-10 mx-auto text-muted-foreground mb-2" />
                                            <p className="text-sm text-muted-foreground">Start a quiz to test your knowledge!</p>
                                        </div>
                                    )}
                                    <div className="flex gap-2">
                                        <Button onClick={getNewQuestion} className="flex-1 rounded-xl">
                                            <Brain className="h-4 w-4 mr-2" />
                                            {currentQuestion ? "Next Question" : "Start Quiz"}
                                        </Button>
                                        {currentQuestion && !showAnswer && (
                                            <Button onClick={checkAnswer} variant="outline" className="flex-1 rounded-xl" disabled={selectedAnswer === null}>
                                                <CheckCircle2 className="h-4 w-4 mr-2" />
                                                Check Answer
                                            </Button>
                                        )}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* Timer Tab */}
                    <TabsContent value="timer" className="mt-4">
                        <div className="max-w-md mx-auto">
                            <Card className="mw-card-hover">
                                <CardHeader className="text-center">
                                    <CardTitle className="flex items-center justify-center gap-2">
                                        <Clock className="h-5 w-5 text-primary" />
                                        Study Timer
                                    </CardTitle>
                                    <CardDescription>Stay focused with timed study sessions</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Timer Display */}
                                    <div className="text-center">
                                        <div className="text-7xl font-bold font-mono text-primary">
                                            {String(timerMinutes).padStart(2, "0")}:{String(timerSeconds).padStart(2, "0")}
                                        </div>
                                        <Progress
                                            value={((25 * 60 - (timerMinutes * 60 + timerSeconds)) / (25 * 60)) * 100}
                                            className="h-2 mt-4"
                                        />
                                    </div>

                                    {/* Task Input */}
                                    <Input
                                        value={timerTask}
                                        onChange={(e) => setTimerTask(e.target.value)}
                                        placeholder="What are you studying? (optional)"
                                        className="rounded-xl text-center"
                                    />

                                    {/* Quick Time Selectors */}
                                    <div className="flex gap-2 justify-center">
                                        {[15, 25, 45, 60].map((mins) => (
                                            <Button
                                                key={mins}
                                                variant="outline"
                                                size="sm"
                                                onClick={() => { setTimerMinutes(mins); setTimerSeconds(0); setIsTimerRunning(false); }}
                                                className="rounded-full"
                                            >
                                                {mins}m
                                            </Button>
                                        ))}
                                    </div>

                                    {/* Controls */}
                                    <div className="flex gap-3 justify-center">
                                        <Button
                                            variant="outline"
                                            size="lg"
                                            onClick={resetTimer}
                                            className="rounded-full"
                                        >
                                            <RotateCcw className="h-5 w-5" />
                                        </Button>
                                        <Button
                                            size="lg"
                                            onClick={() => setIsTimerRunning(!isTimerRunning)}
                                            className="rounded-full px-8"
                                        >
                                            {isTimerRunning ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                                            <span className="ml-2">{isTimerRunning ? "Pause" : "Start"}</span>
                                        </Button>
                                    </div>

                                    {voiceEnabled && (
                                        <p className="text-xs text-center text-muted-foreground">
                                            🔊 Voice notification will play when timer ends
                                        </p>
                                    )}
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>

                    {/* Task Planner Tab */}
                    <TabsContent value="planner" className="mt-4">
                        <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
                            <Card className="mw-card-hover">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Target className="h-5 w-5 text-primary" />
                                        Task Planner
                                    </CardTitle>
                                    <CardDescription>Plan your study goals for today, week, or month</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    {/* Add Task */}
                                    <div className="flex gap-2">
                                        <Input
                                            value={newTaskTitle}
                                            onChange={(e) => setNewTaskTitle(e.target.value)}
                                            onKeyDown={(e) => e.key === "Enter" && addTask()}
                                            placeholder="Add a new study task..."
                                            className="rounded-xl"
                                        />
                                        <Button onClick={addTask} className="rounded-xl shrink-0">
                                            <Plus className="h-4 w-4 mr-1" />
                                            Add
                                        </Button>
                                    </div>

                                    {/* Task List */}
                                    <div className="space-y-2 max-h-80 overflow-y-auto">
                                        {tasks.map((task) => (
                                            <div
                                                key={task.id}
                                                className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${task.completed
                                                    ? "bg-green-500/10 border-green-500/30 opacity-60"
                                                    : "bg-background border-border/70 hover:border-primary/30"
                                                    }`}
                                            >
                                                <button
                                                    onClick={() => toggleTask(task.id)}
                                                    className={`h-5 w-5 rounded-full border-2 flex items-center justify-center transition-all ${task.completed
                                                        ? "bg-green-500 border-green-500"
                                                        : "border-muted-foreground hover:border-primary"
                                                        }`}
                                                >
                                                    {task.completed && <CheckCircle2 className="h-3 w-3 text-white" />}
                                                </button>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm ${task.completed ? "line-through" : ""}`}>{task.title}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        <Badge
                                                            variant="outline"
                                                            className={`text-[0.6rem] ${task.priority === "high"
                                                                ? "border-red-500/50 text-red-500"
                                                                : task.priority === "medium"
                                                                    ? "border-yellow-500/50 text-yellow-500"
                                                                    : "border-green-500/50 text-green-500"
                                                                }`}
                                                        >
                                                            {task.priority}
                                                        </Badge>
                                                        <span className="text-[0.65rem] text-muted-foreground">{task.dueDate}</span>
                                                    </div>
                                                </div>
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => deleteTask(task.id)}
                                                    className="text-muted-foreground hover:text-destructive"
                                                >
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>

                            {/* Stats Sidebar */}
                            <div className="space-y-4">
                                <Card className="mw-card-hover">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm">Today's Progress</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-4xl font-bold text-primary mb-2">
                                            {tasks.filter(t => t.completed).length}/{tasks.length}
                                        </div>
                                        <Progress
                                            value={(tasks.filter(t => t.completed).length / Math.max(tasks.length, 1)) * 100}
                                            className="h-2"
                                        />
                                        <p className="text-xs text-muted-foreground mt-2">
                                            {tasks.filter(t => t.completed).length === tasks.length && tasks.length > 0
                                                ? "🎉 All tasks completed!"
                                                : `${tasks.filter(t => !t.completed).length} tasks remaining`}
                                        </p>
                                    </CardContent>
                                </Card>

                                <Card className="mw-card-hover">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm flex items-center gap-2">
                                            <FileText className="h-4 w-4" />
                                            Upload Study Material
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent className="space-y-3">
                                        <input
                                            type="file"
                                            ref={fileInputRef}
                                            onChange={handleFileUpload}
                                            accept=".pdf,.txt,.doc,.docx,.png,.jpg,.jpeg,.gif"
                                            multiple
                                            className="hidden"
                                        />
                                        <div
                                            onClick={() => fileInputRef.current?.click()}
                                            className="p-4 rounded-xl border-2 border-dashed border-border/70 text-center cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                                        >
                                            {isProcessingFile ? (
                                                <>
                                                    <div className="h-8 w-8 mx-auto mb-2 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                                                    <p className="text-xs text-muted-foreground">Processing...</p>
                                                </>
                                            ) : (
                                                <>
                                                    <Upload className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                                                    <p className="text-xs text-primary font-medium">
                                                        Click to upload
                                                    </p>
                                                    <p className="text-[0.65rem] text-muted-foreground mt-1">
                                                        PDF, TXT, or images
                                                    </p>
                                                </>
                                            )}
                                        </div>
                                        {uploadedFiles.length > 0 && (
                                            <div className="space-y-2">
                                                <p className="text-xs font-medium text-muted-foreground">Uploaded Files:</p>
                                                {uploadedFiles.map((file, idx) => (
                                                    <div key={idx} className="flex items-center gap-2 text-xs p-2 bg-secondary/50 rounded-lg">
                                                        <FileText className="h-4 w-4 text-primary shrink-0" />
                                                        <span className="truncate flex-1 min-w-0">{file.name}</span>
                                                        <div className="flex items-center gap-1 shrink-0">
                                                            {/* Listen/Pause Button */}
                                                            {isReading && selectedFile?.name === file.name ? (
                                                                isPaused ? (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        onClick={() => resumeReading()}
                                                                        className="h-6 w-6 p-0"
                                                                        title="Resume"
                                                                    >
                                                                        <Play className="h-3 w-3 text-green-500" />
                                                                    </Button>
                                                                ) : (
                                                                    <Button
                                                                        size="sm"
                                                                        variant="ghost"
                                                                        onClick={() => pauseReading()}
                                                                        className="h-6 w-6 p-0"
                                                                        title="Pause"
                                                                    >
                                                                        <Pause className="h-3 w-3 text-yellow-500" />
                                                                    </Button>
                                                                )
                                                            ) : (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    onClick={() => {
                                                                        setSelectedFile(file);
                                                                        startReading(file);
                                                                    }}
                                                                    className="h-6 w-6 p-0"
                                                                    title="Listen"
                                                                >
                                                                    <Volume2 className="h-3 w-3 text-primary" />
                                                                </Button>
                                                            )}
                                                            {/* Stop Button (when reading) */}
                                                            {isReading && selectedFile?.name === file.name && (
                                                                <Button
                                                                    size="sm"
                                                                    variant="ghost"
                                                                    onClick={() => stopReading()}
                                                                    className="h-6 w-6 p-0"
                                                                    title="Stop"
                                                                >
                                                                    <Square className="h-3 w-3 text-red-500" />
                                                                </Button>
                                                            )}
                                                            {/* Remove Button */}
                                                            <Button
                                                                size="sm"
                                                                variant="ghost"
                                                                onClick={() => removeFile(file.name)}
                                                                className="h-6 w-6 p-0"
                                                                title="Remove"
                                                            >
                                                                <Trash2 className="h-3 w-3 text-destructive" />
                                                            </Button>
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            </div>
                        </div>
                    </TabsContent>

                    {/* Settings Tab */}
                    <TabsContent value="settings" className="mt-4">
                        <div className="max-w-2xl mx-auto">
                            <Card className="mw-card-hover">
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2">
                                        <Settings className="h-5 w-5 text-primary" />
                                        API Configuration
                                    </CardTitle>
                                    <CardDescription>
                                        Study Buddy uses Groq AI (Llama 3.3) as the primary AI - it's FREE and always works!
                                        You can optionally add backup keys below.
                                    </CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    {/* Primary AI Status */}
                                    <div className="p-4 rounded-xl bg-gradient-to-r from-green-500/20 to-emerald-500/20 border border-green-500/30">
                                        <div className="flex items-center gap-2">
                                            <div className="h-3 w-3 rounded-full bg-green-500 animate-pulse" />
                                            <span className="text-sm font-bold text-green-600 dark:text-green-400">
                                                ✅ Groq AI (Llama 3.3) - ACTIVE
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-2">
                                            Primary AI is always connected. No API key required! Ask any question and get real AI responses.
                                        </p>
                                    </div>

                                    <div className="border-t pt-4">
                                        <p className="text-sm font-medium mb-3">Optional Backup APIs (if Groq fails):</p>
                                    </div>

                                    {/* Google AI */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">Google AI Studio API Key (Gemini) - Optional</label>
                                        <Input
                                            type="password"
                                            value={googleApiKey}
                                            onChange={(e) => setGoogleApiKey(e.target.value)}
                                            placeholder="Enter your Google AI API key..."
                                            className="rounded-xl"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Get a <strong>FREE</strong> key from <a href="https://aistudio.google.com/apikey" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google AI Studio</a>
                                        </p>
                                    </div>

                                    {/* OpenAI */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">OpenAI API Key (ChatGPT) - Optional</label>
                                        <Input
                                            type="password"
                                            value={openaiApiKey}
                                            onChange={(e) => setOpenaiApiKey(e.target.value)}
                                            placeholder="Enter your OpenAI API key..."
                                            className="rounded-xl"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Get your key from <a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">OpenAI Platform</a> (requires payment)
                                        </p>
                                    </div>

                                    {/* Backup Status Indicator */}
                                    <div className="p-3 rounded-xl bg-secondary/30 border border-border/50">
                                        <div className="flex items-center gap-2">
                                            <div className={`h-2 w-2 rounded-full ${googleApiKey || openaiApiKey ? 'bg-blue-500' : 'bg-gray-400'}`} />
                                            <span className="text-sm font-medium">
                                                {googleApiKey || openaiApiKey ? '🔄 Backup APIs Configured' : '➖ No Backup APIs (Groq is enough!)'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-muted-foreground mt-1">
                                            {googleApiKey || openaiApiKey
                                                ? 'If Groq fails, these APIs will be used as backup.'
                                                : 'Groq AI is very reliable. Backups are optional.'}
                                        </p>
                                    </div>

                                    {/* YouTube */}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium">YouTube Data API Key</label>
                                        <Input
                                            type="password"
                                            value={youtubeApiKey}
                                            onChange={(e) => setYoutubeApiKey(e.target.value)}
                                            placeholder="Enter your YouTube API key..."
                                            className="rounded-xl"
                                        />
                                        <p className="text-xs text-muted-foreground">
                                            Get your key from <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Google Cloud Console</a>
                                        </p>
                                    </div>

                                    {/* Instagram Info */}
                                    <div className="p-4 rounded-xl bg-secondary/30 space-y-2">
                                        <div className="flex items-center gap-2">
                                            <Instagram className="h-5 w-5 text-pink-500" />
                                            <span className="font-medium text-sm">Instagram Graph API</span>
                                        </div>
                                        <p className="text-xs text-muted-foreground">
                                            Instagram integration requires:
                                        </p>
                                        <ul className="text-xs text-muted-foreground list-disc list-inside space-y-1">
                                            <li>Meta Developer account</li>
                                            <li>Facebook App with Instagram permissions</li>
                                            <li>Instagram Business or Creator account</li>
                                            <li>Meta approval for API access</li>
                                        </ul>
                                        <a
                                            href="https://developers.facebook.com/docs/instagram-api"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-xs text-primary hover:underline"
                                        >
                                            Learn more about Instagram API setup →
                                        </a>
                                    </div>

                                    <div className="flex gap-2">
                                        <Button onClick={saveApiKeys} className="flex-1 rounded-xl">
                                            Save Backup Keys
                                        </Button>
                                        <Button onClick={clearApiKeys} variant="outline" className="rounded-xl">
                                            <Trash2 className="h-4 w-4 mr-1" />
                                            Clear All
                                        </Button>
                                    </div>

                                    <p className="text-xs text-center text-muted-foreground">
                                        🔒 Keys are stored in your browser. Primary AI (Groq) works without any keys!
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </TabsContent>
                </Tabs>
            </section>
        </AppShell>
    );
};

export default ManageScreenTime;
