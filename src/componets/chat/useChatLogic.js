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
      let newMsg = "";

      if (step.type === "response") {
        newMsg = step.first_chunk ? `<< ${step.response}` : step.response;
      }
      if (step.type === "query") {
        newMsg = `>> ${step.query}`;
        indexRef.current = 1;
      }
      if (step.type === "data") {
        newMsg = `   ${step.data}`;
      }
      if (step.type === "step") {
        newMsg = `  ${indexRef.current}. ${step.step}`;
        indexRef.current += 1;
      }

      return [...prev, newMsg];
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
