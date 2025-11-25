import { useEffect, useState } from "react";
import { socket } from "../socket";

export default function Participant() {
    const [username, setUsername] = useState("");
    const [joined, setJoined] = useState(false);
    const [question, setQuestion] = useState(null);
    const [timer, setTimer] = useState(0);
    const [leaderboard, setLeaderboard] = useState([]);

    useEffect(() => {
        socket.on("receiveQuestion", (q) => setQuestion(q));
        socket.on("startCountdown", (time) => startTimer(time));
        socket.on("leaderboard", (users) => {
            const sorted = [...users].sort((a, b) => b.score - a.score);
            setLeaderboard(sorted);
        });

        return () => {
            socket.off("receiveQuestion");
            socket.off("startCountdown");
            socket.off("leaderboard");
        };
    }, []);

    const startTimer = (time) => {
        setTimer(time);
        const interval = setInterval(() => {
            setTimer((t) => {
                if (t <= 1) {
                    clearInterval(interval);
                    return 0;
                }
                return t - 1;
            });
        }, 1000);
    };

    const joinQuiz = () => {
        socket.emit("joinQuiz", username);
        setJoined(true);
    };

    const submitAnswer = (ans) => {
        socket.emit("submitAnswer", { username, answer: ans });
    };

    if (!joined)
        return (
            <div>
                <h2>Join the Quiz</h2>
                <input
                    placeholder="Enter your name"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                />
                <button onClick={joinQuiz}>Join</button>
            </div>
        );

    return (
        <div style={{ padding: "1rem" }}>
            {question ? (
                <>
                    <h2>{question.text}</h2>
                    {question.options.map((opt, i) => (
                        <button key={i} onClick={() => submitAnswer(opt)}>
                            {opt}
                        </button>
                    ))}
                    <p>⏱ Time left: {timer}s</p>
                </>
            ) : (
                <h2>Waiting for admin to start...</h2>
            )}

            <hr />
            <h3>🏆 Leaderboard</h3>
            <ul>
                {leaderboard.map((user, i) => (
                    <li key={i}>
                        {i + 1}. {user.username} — {user.score} pts
                    </li>
                ))}
            </ul>
        </div>
    );
}
