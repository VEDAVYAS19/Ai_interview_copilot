"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  createInterviewSocketUrl,
  startMockInterview,
  submitMockInterviewAnswer,
  uploadResume,
} from "@/lib/api";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useApp } from "@/store/app";

type ResumeUploadState = {
  resumeId: number;
  chunksCreated: number;
  preview: string;
};

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  onstart: null | (() => void);
  onresult: null | ((event: SpeechRecognitionEventLike) => void);
  onerror: null | (() => void);
  onend: null | (() => void);
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<{
    0: { transcript?: string };
    isFinal: boolean;
    length: number;
  }>;
};

function getSpeechRecognitionCtor() {
  const speechWindow = window as Window & {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };

  return speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition || null;
}

export function ResumeActionPanel() {
  const authToken = useApp((state) => state.authToken);
  const setLoginOpen = useApp((state) => state.setLoginOpen);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [result, setResult] = useState<ResumeUploadState | null>(null);
  const [error, setError] = useState("");

  const handleUpload = useCallback(async () => {
    if (!authToken) {
      setLoginOpen(true);
      toast.info("Sign in to upload your resume.");
      return;
    }

    if (!selectedFile) {
      setError("Choose a PDF resume before uploading.");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const response = await uploadResume(authToken, selectedFile);
      setResult({
        resumeId: response.resume_id,
        chunksCreated: response.chunks_created,
        preview: response.preview,
      });
      toast.success("Resume uploaded and indexed.");
    } catch (uploadError) {
      const message = uploadError instanceof Error ? uploadError.message : "Resume upload failed.";
      setError(message);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }, [authToken, selectedFile, setLoginOpen]);

  return (
    <div className="action-shell action-resume">
      <div className="action-shell-head">
        <div>
          <div className="action-kicker">UPLOAD RESUME</div>
          <div className="action-title">Connect your PDF to the interview engine.</div>
        </div>
        <div className="action-pill">Protected</div>
      </div>
      <label className="upload-dropzone">
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => {
            setSelectedFile(event.target.files?.[0] ?? null);
            setError("");
          }}
        />
        <span>{selectedFile ? selectedFile.name : "Drop or choose a PDF resume"}</span>
      </label>
      <div className="action-row">
        <button className="btn bk" type="button" onClick={handleUpload} disabled={uploading}>
          {uploading ? "UPLOADING..." : authToken ? "UPLOAD →" : "SIGN IN TO UPLOAD →"}
        </button>
        {selectedFile ? (
          <div className="action-meta">{Math.round(selectedFile.size / 1024)} KB ready</div>
        ) : (
          <div className="action-meta">PDF only</div>
        )}
      </div>
      {error ? <div className="action-error">{error}</div> : null}
      {result ? (
        <div className="action-result">
          <div className="action-result-row">
            <span>Resume ID</span>
            <strong>{result.resumeId}</strong>
          </div>
          <div className="action-result-row">
            <span>Chunks created</span>
            <strong>{result.chunksCreated}</strong>
          </div>
          <p>
            {result.preview.slice(0, 180)}
            {result.preview.length > 180 ? "..." : ""}
          </p>
        </div>
      ) : null}
    </div>
  );
}

export function LiveInterviewPanel() {
  const authToken = useApp((state) => state.authToken);
  const setLoginOpen = useApp((state) => state.setLoginOpen);
  const [enabled, setEnabled] = useState(false);
  const [prompt, setPrompt] = useState("");
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);
  const [transcript, setTranscript] = useState("Type a question or prompt to generate an answer.");
  const [answer, setAnswer] = useState("Your response will appear here.");
  const [followups, setFollowups] = useState<string[]>([]);
  const [statusMessage, setStatusMessage] = useState("Disconnected");
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const initialPromptRef = useRef<string>("");

  const stopCapture = useCallback(() => {
    setEnabled(false);
  }, []);

  const { status, send } = useWebSocket({
    url: authToken && enabled ? createInterviewSocketUrl(authToken) : undefined,
    enabled: Boolean(authToken && enabled),
    reconnect: false,
    onMessage: useCallback((payload: string) => {
      try {
        const data = JSON.parse(payload) as {
          type?: string;
          message?: string;
          text?: string;
          questions?: string[];
        };

        if (data.type === "connected") {
          setStatusMessage(data.message || "Connected");
        } else if (data.type === "status") {
          setStatusMessage(data.message || "Working...");
        } else if (data.type === "transcript") {
          setTranscript(data.text || "");
        } else if (data.type === "answer") {
          setAnswer(data.text || "");
        } else if (data.type === "followups") {
          setFollowups(data.questions || []);
        } else if (data.type === "error") {
          setStatusMessage(data.message || "WebSocket error");
          toast.error(data.message || "Live interview failed.");
        }
      } catch {
        setStatusMessage(payload);
      }
    }, []),
  });

  useEffect(() => {
    if (!enabled) {
      stopCapture();
    }
  }, [enabled, stopCapture]);

  useEffect(() => {
    if (status !== "open" || !pendingPrompt) {
      return;
    }

    send(JSON.stringify({ type: "prompt", text: pendingPrompt }));
    setPendingPrompt(null);
  }, [pendingPrompt, send, status]);

  const handleSend = useCallback(() => {
    if (!authToken) {
      setLoginOpen(true);
      toast.info("Sign in to use live interview mode.");
      return;
    }

    if (!prompt.trim()) {
      toast.info("Type a question before sending.");
      return;
    }

    setPendingPrompt(prompt);
    setStatusMessage("Sending prompt...");

    if (status === "open") {
      send(JSON.stringify({ type: "prompt", text: prompt }));
      setPendingPrompt(null);
      return;
    }

    if (!enabled) {
      setEnabled(true);
      setStatusMessage("Connecting...");
    }
  }, [authToken, enabled, prompt, send, setLoginOpen, status]);

  const handlePromptKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        handleSend();
      }
    },
    [handleSend],
  );

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const handleMicClick = useCallback(() => {
    const speechWindow = window as Window & {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRecognitionCtor =
      speechWindow.SpeechRecognition || speechWindow.webkitSpeechRecognition;

    if (!SpeechRecognitionCtor) {
      toast.error("Your browser does not support microphone transcription.");
      return;
    }

    if (listening) {
      stopListening();
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = true;

    recognition.onstart = () => {
      setListening(true);
      setStatusMessage("Listening...");
      setEnabled(true);
    };

    // capture the prompt at the start so interim updates replace (not duplicate)
    initialPromptRef.current = prompt;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const results = Array.from(event.results);
      const transcriptText = results
        .map((r) => r[0]?.transcript || "")
        .join(" ")
        .trim();
      if (!transcriptText) return;

      // If result is final, update the initial prompt reference so subsequent recognitions append
      const isFinal = results[results.length - 1].isFinal;
      const base = initialPromptRef.current ? `${initialPromptRef.current} ` : "";
      const combined = `${base}${transcriptText}`.trim();
      setPrompt(combined);

      if (isFinal) {
        initialPromptRef.current = combined;
      }
    };

    recognition.onerror = () => {
      toast.error("Could not read microphone input.");
      setStatusMessage("Microphone unavailable");
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [listening, prompt, stopListening]);

  const handleConnect = useCallback(() => {
    if (!authToken) {
      setLoginOpen(true);
      toast.info("Sign in to use live interview mode.");
      return;
    }

    setEnabled(true);
    setStatusMessage("Ready to send prompt...");
  }, [authToken, setLoginOpen]);

  const handleDisconnect = useCallback(() => {
    setPrompt("");
    setEnabled(false);
    setPendingPrompt(null);
    stopListening();
    setTranscript("Type a question or prompt to generate an answer.");
    setAnswer("Your response will appear here.");
    setFollowups([]);
    setStatusMessage("Disconnected");
  }, [stopListening]);

  const handleFollowupClick = useCallback((item: string) => {
    setPrompt(item);
    setStatusMessage("Follow-up question loaded into the prompt box.");
  }, []);

  return (
    <div className="action-shell action-live">
      <div className="action-shell-head">
        <div>
          <div className="action-kicker">LIVE INTERVIEW</div>
          <div className="action-title">Type a prompt and generate an interview answer.</div>
        </div>
        <div className={`action-pill ${status === "open" ? "live" : ""}`}>{status}</div>
      </div>
      <div className="action-row">
        <button className="btn bk" type="button" onClick={handleConnect} disabled={enabled}>
          {enabled ? "CONNECTED" : authToken ? "CONNECT →" : "SIGN IN TO CONNECT →"}
        </button>
        <button className="btn" type="button" onClick={handleDisconnect} disabled={!enabled}>
          DISCONNECT
        </button>
      </div>
      <div className="live-grid">
        <div className="live-card live-card-input">
          <div className="live-label">YOUR PROMPT</div>
          <div className="live-composer">
            <textarea
              className="live-textarea"
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              onKeyDown={handlePromptKeyDown}
              placeholder="Type a live interview question or prompt..."
              rows={5}
            />
            <button
              className={"live-mic" + (listening ? " active" : "")}
              type="button"
              onClick={handleMicClick}
              aria-label={listening ? "Stop microphone input" : "Start microphone input"}
              title={listening ? "Stop microphone input" : "Start microphone input"}
            >
              <span aria-hidden>🎤</span>
            </button>
          </div>
          <div className="live-input-row">
            <div className="action-meta">Press Enter to send, Shift+Enter for a new line.</div>
            <button
              className="btn y live-send"
              type="button"
              onClick={handleSend}
              disabled={!prompt.trim()}
            >
              Send
            </button>
          </div>
        </div>
        <div className="live-card live-card-alt">
          <div className="live-label">AI RESPONSE</div>
          <p>{answer}</p>
        </div>
      </div>
      <div className="action-meta">{statusMessage}</div>
      {followups.length ? (
        <div className="followup-list">
          {followups.map((item) => (
            <button
              key={item}
              type="button"
              className="followup-chip"
              onClick={() => handleFollowupClick(item)}
            >
              {item}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

export function MockInterviewPanel() {
  const authToken = useApp((state) => state.authToken);
  const setLoginOpen = useApp((state) => state.setLoginOpen);
  const [sessionId, setSessionId] = useState("");
  const [question, setQuestion] = useState("Start a mock interview to get your first question.");
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState("");
  const [score, setScore] = useState<number | null>(null);
  const [turnsCompleted, setTurnsCompleted] = useState(0);
  const [maxTurns, setMaxTurns] = useState(5);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setListening(false);
  }, []);

  const handleStart = useCallback(async () => {
    if (!authToken) {
      setLoginOpen(true);
      toast.info("Sign in to start mock interview mode.");
      return;
    }

    setLoading(true);

    try {
      const session = await startMockInterview(authToken);
      setSessionId(session.session_id);
      setQuestion(session.question);
      setTurnsCompleted(session.turns_completed);
      setMaxTurns(session.max_turns);
      setCompleted(false);
      setFeedback("");
      setScore(null);
      setAnswer("");
      toast.success("Mock interview started.");
    } catch (mockError) {
      const message =
        mockError instanceof Error ? mockError.message : "Unable to start mock interview.";
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }, [authToken, setLoginOpen]);

  const handleSubmit = useCallback(async () => {
    if (!authToken) {
      setLoginOpen(true);
      toast.info("Sign in to submit mock answers.");
      return;
    }

    if (!sessionId) {
      toast.info("Start a mock interview first.");
      return;
    }

    if (!answer.trim()) {
      toast.info("Write an answer before submitting.");
      return;
    }

    setLoading(true);

    try {
      const response = await submitMockInterviewAnswer(authToken, sessionId, answer);
      setQuestion(response.next_question || "Mock interview complete.");
      setTurnsCompleted(response.turns_completed);
      setMaxTurns(response.max_turns);
      setCompleted(response.completed);
      setFeedback(response.feedback);
      setScore(response.score);
      setAnswer("");
      toast.success(`Scored ${response.score}/100`);
    } catch (mockError) {
      const err = mockError as { status?: number };
      if (err && typeof err.status === "number" && err.status === 401) {
        setLoginOpen(true);
        toast.error("Session expired — please sign in again.");
      } else {
        const message = mockError instanceof Error ? mockError.message : "Unable to submit answer.";
        toast.error(message);
      }
    } finally {
      setLoading(false);
    }
  }, [answer, authToken, sessionId, setLoginOpen]);

  const handleMicClick = useCallback(() => {
    const SpeechRecognitionCtor = getSpeechRecognitionCtor();

    if (!SpeechRecognitionCtor) {
      toast.error("Your browser does not support microphone transcription.");
      return;
    }

    if (listening) {
      stopListening();
      return;
    }

    const recognition = new SpeechRecognitionCtor();
    recognition.lang = "en-US";
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;
    recognition.continuous = true;

    recognition.onstart = () => {
      setListening(true);
      setLoading(false);
    };

    // store initial answer so interim results replace instead of duplicate
    const initial = answer;
    const initialRef = { current: initial };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const results = Array.from(event.results);
      const transcriptText = results
        .map((r) => r[0]?.transcript || "")
        .join(" ")
        .trim();
      if (!transcriptText) return;
      const isFinal = results[results.length - 1].isFinal;
      const base = initialRef.current ? `${initialRef.current} ` : "";
      const combined = `${base}${transcriptText}`.trim();
      setAnswer(combined);
      if (isFinal) initialRef.current = combined;
    };

    recognition.onerror = () => {
      toast.error("Could not read microphone input.");
      setListening(false);
    };

    recognition.onend = () => {
      setListening(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
  }, [answer, authToken, listening, setLoginOpen, stopListening]);

  useEffect(() => () => stopListening(), [stopListening]);

  return (
    <div className="action-shell action-mock">
      <div className="action-shell-head">
        <div>
          <div className="action-kicker">MOCK INTERVIEW</div>
          <div className="action-title">Get scored feedback from the backend evaluator.</div>
        </div>
        <div className="action-pill">
          {turnsCompleted}/{maxTurns}
        </div>
      </div>
      <div className="mock-session-grid">
        <div className="mock-session-side">
          <div className="live-card mock-question">
            <div className="live-label">QUESTION</div>
            <p>{question}</p>
          </div>
        </div>
        <div className="mock-session-main">
          <div className="mock-composer">
            <textarea
              className="mock-textarea"
              value={answer}
              onChange={(event) => setAnswer(event.target.value)}
              placeholder="Type your answer here..."
              rows={5}
              maxLength={3000}
            />
            <button
              className={"mock-mic" + (listening ? " active" : "")}
              type="button"
              onClick={handleMicClick}
              aria-label={listening ? "Stop microphone input" : "Start microphone input"}
              title={listening ? "Stop microphone input" : "Start microphone input"}
            >
              <span aria-hidden>🎤</span>
            </button>
          </div>
          <div className="action-meta">{answer.length}/3000 characters</div>
          <div className="action-row">
            <button className="btn bk" type="button" onClick={handleStart} disabled={loading}>
              {sessionId
                ? "RESTART SESSION →"
                : authToken
                  ? "START MOCK SESSION →"
                  : "SIGN IN TO START →"}
            </button>
            <button
              className="btn"
              type="button"
              onClick={handleSubmit}
              disabled={loading || !sessionId}
            >
              SUBMIT ANSWER
            </button>
          </div>
        </div>
      </div>
      {score !== null ? <div className="action-score">Score: {score}/100</div> : null}
      {feedback ? <div className="action-feedback">{feedback}</div> : null}
      {completed ? (
        <div className="action-meta">
          Session completed. Start a new run to continue practicing.
        </div>
      ) : (
        <div className="action-meta">Backend session id: {sessionId || "waiting to start"}</div>
      )}
    </div>
  );
}
