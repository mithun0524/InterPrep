"use client";

import Image from "next/image";
import { toast } from "sonner";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/utils";
import { vapi } from "@/lib/vapi.sdk";
import { interviewer } from "@/constants";
import { createFeedback } from "@/lib/actions/general.action";

enum CallStatus {
  INACTIVE = "INACTIVE",
  CONNECTING = "CONNECTING",
  ACTIVE = "ACTIVE",
  FINISHED = "FINISHED",
}

interface SavedMessage {
  role: "user" | "system" | "assistant";
  content: string;
}

const Agent = ({ userName, interviewId, questions }: AgentProps) => {
  const router = useRouter();
  const [callStatus, setCallStatus] = useState<CallStatus>(CallStatus.INACTIVE);
  const [messages, setMessages] = useState<SavedMessage[]>([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Guards against the end-of-call work running twice (call-end + End button, StrictMode).
  const handledRef = useRef(false);
  const messagesRef = useRef<SavedMessage[]>([]);

  const lastMessage = messages[messages.length - 1]?.content ?? "";

  useEffect(() => {
    const onCallStart = () => setCallStatus(CallStatus.ACTIVE);
    const onCallEnd = () => setCallStatus(CallStatus.FINISHED);

    const onMessage = (message: unknown) => {
      const msg = message as {
        type?: string;
        transcriptType?: string;
        role?: string;
        transcript?: string;
      };
      if (msg?.type === "transcript" && msg.transcriptType === "final") {
        const role: SavedMessage["role"] =
          msg.role === "user" || msg.role === "system" ? msg.role : "assistant";
        const content = typeof msg.transcript === "string" ? msg.transcript : "";
        messagesRef.current = [...messagesRef.current, { role, content }];
        setMessages(messagesRef.current);
      }
    };

    const onSpeechStart = () => setIsSpeaking(true);
    const onSpeechEnd = () => setIsSpeaking(false);

    const onError = (error: unknown) => {
      // Vapi reports a normal hang-up as an "ejection" error.
      const errorStr = String((error as { error?: unknown })?.error ?? error);
      if (/ejection|Meeting has ended/i.test(errorStr)) return;
      console.error("Vapi error:", error);
    };

    vapi.on("call-start", onCallStart);
    vapi.on("call-end", onCallEnd);
    vapi.on("message", onMessage);
    vapi.on("speech-start", onSpeechStart);
    vapi.on("speech-end", onSpeechEnd);
    vapi.on("error", onError);

    return () => {
      vapi.off("call-start", onCallStart);
      vapi.off("call-end", onCallEnd);
      vapi.off("message", onMessage);
      vapi.off("speech-start", onSpeechStart);
      vapi.off("speech-end", onSpeechEnd);
      vapi.off("error", onError);
      // Leaving the page mid-call must not keep the microphone and call running.
      vapi.stop();
    };
  }, []);

  useEffect(() => {
    if (callStatus !== CallStatus.FINISHED || handledRef.current) return;
    handledRef.current = true;

    const transcript = messagesRef.current;
    if (!transcript.some((m) => m.role === "user" && m.content.trim())) {
      toast.error("No answers were recorded, so there is nothing to score.");
      handledRef.current = false;
      setCallStatus(CallStatus.INACTIVE);
      return;
    }

    const fail = (message?: string) => {
      toast.error(message ?? "Could not generate feedback. Please try again.");
      setIsSubmitting(false);
      handledRef.current = false;
      setCallStatus(CallStatus.INACTIVE);
    };

    setIsSubmitting(true);
    createFeedback({ interviewId, transcript })
      .then((result) => {
        if (result.success) router.push(`/interview/${interviewId}/feedback`);
        else fail(result.message);
      })
      .catch(() => fail());
  }, [callStatus, interviewId, router]);

  const handleCall = async () => {
    setCallStatus(CallStatus.CONNECTING);
    messagesRef.current = [];
    setMessages([]);

    try {
      const formattedQuestions = (questions ?? [])
        .map((question) => `- ${question}`)
        .join("\n");

      await vapi.start(interviewer, {
        variableValues: { questions: formattedQuestions },
      });
    } catch (error) {
      console.error("Error starting the call:", error);
      toast.error("Could not start the call. Check your microphone and try again.");
      setCallStatus(CallStatus.INACTIVE);
    }
  };

  // Vapi flushes the final transcript before "call-end", which then sets FINISHED.
  const handleDisconnect = () => {
    vapi.stop();
  };

  return (
    <>
      <div className="call-view">
        {/* AI Interviewer Card */}
        <div className="card-interviewer">
          <div className="avatar">
            <Image
              src="/ai-avatar.png"
              alt="profile-image"
              width={65}
              height={54}
              className="object-cover"
            />
            {isSpeaking && <span className="animate-speak" />}
          </div>
          <h3>AI Interviewer</h3>
        </div>

        {/* User Profile Card */}
        <div className="card-border">
          <div className="card-content">
            <Image
              src="/user-avatar.png"
              alt="profile-image"
              width={539}
              height={539}
              className="rounded-full object-cover size-[120px]"
            />
            <h3>{userName}</h3>
          </div>
        </div>
      </div>

      {messages.length > 0 && (
        <div className="transcript-border">
          <div className="transcript">
            <p
              key={lastMessage}
              className={cn(
                "transition-opacity duration-500 opacity-0",
                "animate-fadeIn opacity-100"
              )}
            >
              {lastMessage}
            </p>
          </div>
        </div>
      )}

      <div className="w-full flex justify-center">
        {isSubmitting ? (
          <p className="text-light-100">Generating your feedback...</p>
        ) : callStatus !== "ACTIVE" ? (
          <button
            className="relative btn-call"
            onClick={() => handleCall()}
            disabled={callStatus === "CONNECTING"}
          >
            <span
              className={cn(
                "absolute animate-ping rounded-full opacity-75",
                callStatus !== "CONNECTING" && "hidden"
              )}
            />

            <span className="relative">
              {callStatus === "INACTIVE" || callStatus === "FINISHED"
                ? "Call"
                : ". . ."}
            </span>
          </button>
        ) : (
          <button className="btn-disconnect" onClick={() => handleDisconnect()}>
            End
          </button>
        )}
      </div>
    </>
  );
};

export default Agent;
