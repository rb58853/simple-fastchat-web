import { useState, useEffect, useRef } from "react";

export default function useChatLogic() {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState("");
    const wsRef = useRef(null);
    const indexRef = useRef(1);

    useEffect(() => {
        const ws = new WebSocket("ws://localhost:8000/chat/ws?chat_id=id");
        wsRef.current = ws;

        ws.onopen = () => console.log("✅ Conectado al servidor WebSocket");

        ws.onmessage = (event) => {
            const data = event.data;
            if (data === "--next") return;
            try {
                const step = JSON.parse(data);
                handleStep(step);
            } catch (err) {
                console.error("Error procesando mensaje:", data, err);
            }
        };

        ws.onclose = () => console.log("❌ Conexión cerrada");
        ws.onerror = (err) => console.error("⚠️ Error WebSocket:", err);

        return () => ws.close();
    }, []);


    const handleStep = (step) => {
        setMessages((prev) => {
            let updated = [...prev];

            if (step.type === "response") {
                // Si es el primer chunk, creamos un nuevo mensaje
                if (step.first_chunk || updated.length === 0) {
                    updated.push(`\n\n${step.response}`);
                } else {
                    // Concatenamos al último mensaje (sin salto de línea)
                    const lastIndex = updated.length - 1;
                    updated[lastIndex] = updated[lastIndex] + step.response;
                }
                return updated;
            }

            if (step.type === "query") {
                indexRef.current = 1;
                return [...updated, `>> ${step.query}`];
            }

            if (step.type === "data") {
                return [...updated, `   ${step.data}`];
            }

            if (step.type === "step") {
                updated.push(`  ${indexRef.current}. ${step.step}`);
                indexRef.current += 1;
                return updated;
            }

            return updated;
        });
    };


    const sendMessage = () => {
        if (input.trim() && wsRef.current?.readyState === WebSocket.OPEN) {
            wsRef.current.send(input);
            setMessages((prev) => [...prev, `>> ${input}`]);
            setInput("");
        }
    };

    return {
        messages,
        input,
        setInput,
        sendMessage,
    };
}
