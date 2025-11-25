import { useState } from "react";
import { socket } from "../socket";

export default function Admin() {
    const [question, setQuestion] = useState("");
    const [options, setOptions] = useState(["", "", "", ""]);
    const [correct, setCorrect] = useState("");
    const [timer, setTimer] = useState(10);

    const sendQuestion = () => {
        if (!question || !correct) return alert("Please enter question & correct answer");

        const data = { text: question, options, correct };
        socket.emit("sendQuestion", data);
        socket.emit("startTimer", timer);
    };

    return (
        <div style={{ padding: "1rem" }}>
            <h2>Admin Panel</h2>
            <input
                placeholder="Enter question"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
            />
            {options.map((opt, i) => (
                <input
                    key={i}
                    placeholder={`Option ${i + 1}`}
                    value={opt}
                    onChange={(e) => {
                        const newOpts = [...options];
                        newOpts[i] = e.target.value;
                        setOptions(newOpts);
                    }}
                />
            ))}
            <input
                placeholder="Correct answer (must match option)"
                value={correct}
                onChange={(e) => setCorrect(e.target.value)}
            />
            <input
                type="number"
                value={timer}
                onChange={(e) => setTimer(e.target.value)}
                placeholder="Timer (seconds)"
            />
            <button onClick={sendQuestion}>Send Question</button>
        </div>
    );
}
