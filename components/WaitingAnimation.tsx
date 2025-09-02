
import React, { useState, useEffect } from 'react';

const waitingMessages = [
  "Initializing research parameters...",
  "Deploying autonomous research agents...",
  "Querying academic and web sources...",
  "Analyzing semantic data clusters...",
  "Identifying key arguments and counter-arguments...",
  "Cross-referencing factual claims...",
  "Synthesizing information into a coherent structure...",
  "Detecting underlying themes and biases...",
  "Compiling source citations...",
  "Formatting the final report...",
];

const WaitingAnimation: React.FC = () => {
  const [message, setMessage] = useState(waitingMessages[0]);
  const [isFading, setIsFading] = useState(false);

  useEffect(() => {
    let index = 0;
    const intervalId = setInterval(() => {
      setIsFading(true);
      setTimeout(() => {
        index = (index + 1) % waitingMessages.length;
        setMessage(waitingMessages[index]);
        setIsFading(false);
      }, 500); // Fade-out duration
    }, 2500); // Time each message is displayed + fade-out time

    return () => clearInterval(intervalId);
  }, []);

  return (
    <div className="text-center p-6 bg-gray-800/50 rounded-lg border border-gray-700 w-full max-w-2xl mx-auto mt-8 animate-fade-in">
      <h2 className="text-xl font-semibold text-blue-400 mb-4">AI Research in Progress</h2>
      <div className="flex items-center justify-center font-mono text-lg text-gray-300 h-8">
        <p className={`transition-opacity duration-500 ease-in-out ${isFading ? 'opacity-0' : 'opacity-100'}`}>
          {message}
        </p>
        <span className="ml-2 w-1 h-5 bg-cyan-400 animate-pulse"></span>
      </div>
    </div>
  );
};

export default WaitingAnimation;
