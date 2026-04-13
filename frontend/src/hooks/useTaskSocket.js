import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { getApiBaseURL } from "../api/client.js";

export function useTaskSocket(accessToken, onEvent) {
  const [connected, setConnected] = useState(false);
  const cbRef = useRef(onEvent);
  cbRef.current = onEvent;

  useEffect(() => {
    if (!accessToken) {
      setConnected(false);
      return undefined;
    }

    const base = getApiBaseURL() || window.location.origin;

    let socket = null;
    const registered = [];

    function register(s, ev, fn) {
      s.on(ev, fn);
      registered.push([ev, fn]);
    }

    /* StrictMode (dev) runs effect setup → cleanup → setup. Connecting immediately opens a
       socket that gets closed a moment later; tearing down mid-flight makes Vite’s ws proxy
       log write ECONNABORTED. Defer one macrotask so StrictMode’s cleanup clears this timer. */
    const t = window.setTimeout(() => {
      socket = io(base, {
        path: "/socket.io",
        transports: ["websocket", "polling"],
        auth: { token: accessToken },
        withCredentials: true,
        autoConnect: true,
      });

      register(socket, "connect", () => setConnected(true));
      register(socket, "disconnect", () => setConnected(false));
      register(socket, "connect_error", () => setConnected(false));

      for (const ev of ["task:created", "task:updated", "task:deleted"]) {
        const fn = (payload) => cbRef.current?.(ev, payload);
        register(socket, ev, fn);
      }
    }, 0);

    return () => {
      window.clearTimeout(t);
      if (socket) {
        for (const [ev, fn] of registered) {
          socket.off(ev, fn);
        }
        socket.close();
      }
      setConnected(false);
    };
  }, [accessToken]);

  return { connected };
}
