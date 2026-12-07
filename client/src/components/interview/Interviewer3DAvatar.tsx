import React, { useState, useEffect, useRef } from 'react';

interface Interviewer3DAvatarProps {
  personaName: string;
  personaRole: string;
  isSpeaking: boolean;
  isListening?: boolean;
  isThinking?: boolean;
  mouthLevel?: number; // 0..1 amplitude from Web Audio AnalyserNode or fallback cadence
}

export const Interviewer3DAvatar: React.FC<Interviewer3DAvatarProps> = ({
  personaName,
  personaRole,
  isSpeaking,
  isListening = false,
  isThinking = false,
  mouthLevel = 0
}) => {
  const isFemale = /ananya/i.test(personaName);
  const [blinking, setBlinking] = useState(false);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 });
  const [breathPhase, setBreathPhase] = useState(0);
  const [fallbackLevel, setFallbackLevel] = useState(0);
  const rafRef = useRef<number>(0);

  // Natural periodic eye blinking every 3.5s - 5s
  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout>;
    let blinkCloseId: ReturnType<typeof setTimeout>;
    const scheduleBlink = () => {
      const delay = 3400 + Math.random() * 1700;
      timeoutId = setTimeout(() => {
        setBlinking(true);
        blinkCloseId = setTimeout(() => {
          setBlinking(false);
          scheduleBlink();
        }, 145);
      }, delay);
    };
    scheduleBlink();
    return () => {
      clearTimeout(timeoutId);
      clearTimeout(blinkCloseId);
    };
  }, []);

  // Gentle breathing & speaking head-nod cadence
  useEffect(() => {
    const start = performance.now();
    const tick = (now: number) => {
      const t = (now - start) / 1000;
      setBreathPhase(Math.sin(t * 1.6));
      if (isSpeaking && mouthLevel === 0) {
        setFallbackLevel(0.25 + Math.abs(Math.sin(t * 11.5)) * 0.65);
      } else {
        setFallbackLevel(0);
      }
      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, [isSpeaking, mouthLevel]);

  const effectiveMouth = isSpeaking ? Math.max(mouthLevel, fallbackLevel) : 0;
  const jawDrop = effectiveMouth * 2.4;
  const headNod = isSpeaking ? Math.sin(breathPhase * 2.5) * 1.6 : breathPhase * 1.2;

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ rx: -y * 7, ry: x * 7 });
  };

  const renderMouth = () => {
    if (!isSpeaking || effectiveMouth < 0.12) {
      return (
        <path
          d="M89 124 Q100 130 111 124"
          stroke="#6B3E2E"
          strokeWidth="2.6"
          strokeLinecap="round"
          fill="none"
        />
      );
    }
    if (effectiveMouth < 0.42) {
      return (
        <ellipse
          cx="100"
          cy={124 + jawDrop * 0.3}
          rx="8.5"
          ry="3.2"
          fill="#3B1D1A"
          stroke="#7C4535"
          strokeWidth="1.4"
        />
      );
    }
    if (effectiveMouth < 0.7) {
      return (
        <g>
          <ellipse
            cx="100"
            cy={125 + jawDrop * 0.4}
            rx="10"
            ry="5.5"
            fill="#3B1D1A"
            stroke="#7C4535"
            strokeWidth="1.5"
          />
          <path d="M93 122.5 Q100 124 107 122.5" stroke="#F8FAFC" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );
    }
    return (
      <g>
        <ellipse
          cx="100"
          cy={126 + jawDrop * 0.5}
          rx="11"
          ry="7.8"
          fill="#3B1D1A"
          stroke="#7C4535"
          strokeWidth="1.6"
        />
        <path d="M92 121.5 Q100 123 108 121.5" stroke="#F8FAFC" strokeWidth="2.2" strokeLinecap="round" />
        <ellipse cx="100" cy={130 + jawDrop * 0.4} rx="5.5" ry="2.4" fill="#B95D58" opacity="0.85" />
      </g>
    );
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
      className="flex flex-col items-center justify-center w-full select-none py-1"
    >
      {/* Studio Video Frame */}
      <div
        style={{
          transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
          transition: 'transform 180ms ease-out'
        }}
        className={`relative w-52 h-52 sm:w-56 sm:h-56 rounded-full p-1.5 transition-all duration-300 ${
          isSpeaking
            ? 'ring-4 ring-emerald-400/55 shadow-[0_0_55px_rgba(16,185,129,0.45)]'
            : isThinking
            ? 'ring-2 ring-amber-400/50 shadow-[0_0_30px_rgba(245,158,11,0.25)]'
            : isListening
            ? 'ring-2 ring-emerald-500/45 shadow-[0_0_30px_rgba(16,185,129,0.22)]'
            : 'ring-2 ring-white/15 shadow-[0_18px_45px_rgba(0,0,0,0.75)]'
        }`}
      >
        {/* Studio Rim Lighting */}
        <div className="absolute inset-0 rounded-full bg-[radial-gradient(circle_at_30%_20%,rgba(16,185,129,0.28),rgba(6,182,212,0.12)_45%,transparent_72%)] pointer-events-none" />

        <div className="w-full h-full rounded-full bg-gradient-to-b from-[#172026] via-[#0E1318] to-[#080A0E] border border-white/15 overflow-hidden relative flex items-end justify-center">
          <svg
            viewBox="0 0 200 210"
            className="w-full h-full"
            style={{
              transform: `translateY(${headNod}px)`,
              transition: 'transform 120ms linear'
            }}
          >
            <defs>
              <radialGradient id="skinShade" cx="42%" cy="35%" r="65%">
                <stop offset="0%" stopColor={isFemale ? '#E8B696' : '#E2AE8C'} />
                <stop offset="72%" stopColor={isFemale ? '#CE9370' : '#C68966'} />
                <stop offset="100%" stopColor="#9E6548" />
              </radialGradient>
              <linearGradient id="blazerShade" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor={isFemale ? '#0F766E' : '#1E293B'} />
                <stop offset="100%" stopColor="#090D12" />
              </linearGradient>
              <radialGradient id="studioRim" cx="25%" cy="18%" r="75%">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                <stop offset="55%" stopColor="#06B6D4" stopOpacity="0.08" />
                <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width="200" height="210" fill="url(#studioRim)" />

            {/* Back Hair for Female Persona */}
            {isFemale && (
              <path
                d="M52 75 C44 110, 44 155, 56 175 L144 175 C156 155, 156 110, 148 75 Z"
                fill="#141418"
              />
            )}

            {/* Shoulders & Blazer */}
            <path
              d="M24 210 C28 164, 58 148, 100 148 C142 148, 172 164, 176 210 Z"
              fill="url(#blazerShade)"
            />
            {/* Shirt & Collar */}
            <path d="M78 149 L100 182 L122 149 Z" fill="#F1F5F9" opacity="0.92" />
            {!isFemale && (
              <path d="M95 162 L100 184 L105 162 L100 156 Z" fill="#059669" />
            )}

            {/* Neck with subtle shadow */}
            <rect x="86" y="128" width="28" height="28" rx="10" fill="#B97E5C" />
            <ellipse cx="100" cy="134" rx="16" ry="7" fill="#8C583C" opacity="0.4" />

            {/* Ears */}
            <ellipse cx="64" cy="96" rx="5.5" ry="10" fill="#C48765" />
            <ellipse cx="136" cy="96" rx="5.5" ry="10" fill="#C48765" />

            {/* Head / Face with 3D Jaw */}
            <path
              d="M66 86 C66 54, 134 54, 134 86 C134 114, 122 138, 100 140 C78 138, 66 114, 66 86 Z"
              fill="url(#skinShade)"
            />

            {/* Hair */}
            {isFemale ? (
              <path
                d="M62 88 C60 48, 140 48, 138 88 C126 68, 92 64, 62 88 Z"
                fill="#18181B"
              />
            ) : (
              <path
                d="M64 82 C62 46, 138 44, 136 82 C126 64, 82 60, 64 82 Z"
                fill="#1E293B"
              />
            )}

            {/* Eyebrows */}
            <path
              d="M78 78 Q86 74 93 77"
              stroke="#1E293B"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />
            <path
              d="M107 77 Q114 74 122 78"
              stroke="#1E293B"
              strokeWidth="2.8"
              strokeLinecap="round"
              fill="none"
            />

            {/* Eyes with Periodic Blinking */}
            {blinking ? (
              <>
                <path d="M79 89 Q86 92 93 89" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                <path d="M107 89 Q114 92 121 89" stroke="#1E293B" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              </>
            ) : (
              <>
                <ellipse cx="86" cy="89" rx="6.2" ry="4.4" fill="#FFFFFF" />
                <circle cx="86" cy="89" r="3.1" fill="#1E293B" />
                <circle cx="87.2" cy="87.8" r="1.1" fill="#FFFFFF" />

                <ellipse cx="114" cy="89" rx="6.2" ry="4.4" fill="#FFFFFF" />
                <circle cx="114" cy="89" r="3.1" fill="#1E293B" />
                <circle cx="115.2" cy="87.8" r="1.1" fill="#FFFFFF" />
              </>
            )}

            {/* Nose Bridge */}
            <path
              d="M100 90 L98 107 Q100 110 103 107"
              stroke="#A96E4F"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
            />

            {/* Syllable-Synced Mouth */}
            {renderMouth()}
          </svg>
        </div>
      </div>

      {/* Live Acoustic Waveform Bars */}
      <div className="flex items-end justify-center gap-1 h-5 mt-3 mb-1.5">
        {[0.45, 0.75, 1, 0.65, 0.9, 0.7, 0.5].map((weight, idx) => {
          const barH = isSpeaking ? Math.max(5, Math.round(5 + effectiveMouth * 17 * weight)) : 4;
          return (
            <span
              key={idx}
              className={`w-1 rounded-full transition-all duration-75 ${
                isSpeaking ? 'bg-emerald-400' : 'bg-zinc-600/60'
              }`}
              style={{ height: `${barH}px` }}
            />
          );
        })}
      </div>

      <div className="text-center">
        <div className="text-sm font-bold text-white">{personaName}</div>
        <div className="text-xs text-emerald-400 font-medium">{personaRole}</div>
      </div>
    </div>
  );
};
