
"use client";

import { useEffect, useState } from "react";
import { urlBase64ToUint8Array } from "@/lib/web-push";
type NotificationPermission =
  | "default"
  | "denied"
  | "granted";
export default function Home() {
  const [status, setStatus] = useState("Registering...");
const [permission, setPermission] =
  useState<NotificationPermission | "unsupported" | "checking">(
    "checking"
  );
  const [subscription, setSubscription] =
  useState<PushSubscription | null>(null);
  
  useEffect(() => {
    let cancelled = false;

    async function registerServiceWorker() {
      if (!("serviceWorker" in navigator)) {
        if (!cancelled) {
          setStatus("Service workers are not supported");
        }
        return;
      }

      try {
        const registration =
          await navigator.serviceWorker.register("/sw.js");

        console.log("Registered:", registration);

        await navigator.serviceWorker.ready;

        if (!cancelled) {
          setStatus("Service worker active");
        }
      } catch (error) {
        console.error("Registration failed:", error);

        if (!cancelled) {
          setStatus("Registration failed");
        }
      }
    }

    registerServiceWorker();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
  if (!("Notification" in window)) {
    setPermission("unsupported");
    return;
  }

  setPermission(Notification.permission);
}, []);

async function requestPermission() {
  if (!("Notification" in window)) {
    setPermission("unsupported");
    return;
  }

  try {
    const result = await Notification.requestPermission();

    setPermission(result);

    console.log("Notification permission:", result);
  } catch (error) {
    console.error("Permission request failed:", error);
  }
}

async function sendLocalNotification() {
  if (!("Notification" in window)) {
    return;
  }

  if (Notification.permission !== "granted") {
    return;
  }

  try {
    const registration =
      await navigator.serviceWorker.ready;

    await registration.showNotification("PWA Push Lab", {
      body: "Our first notification is working in the background!",
      icon: "/icon-192x192.png",
    });
  } catch (error) {
    console.error("Notification failed:", error);
  }
}

async function sendRemoteNotification() {
  if (!subscription) {
    console.error("Please subscribe first");
    return;
  }

  try {
    const token = window.prompt("Enter Push Lab test token");

if (!token) return;
    const response = await fetch("/api/push/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(subscription.toJSON()),
    });

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message);
    }

    console.log("Push request accepted:", result);
  } catch (error) {
    console.error("Remote notification failed:", error);
  }
}

async function subscribeToPush() {
  if (
    !("serviceWorker" in navigator) ||
    !("PushManager" in window) ||
    !("Notification" in window)
  ) {
    console.error("Web Push is not supported");
    return;
  }

  if (Notification.permission !== "granted") {
    console.error("Notification permission required");
    return;
  }

  try {
    const publicKey =
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    if (!publicKey) {
      throw new Error("VAPID public key is missing");
    }

    const registration =
      await navigator.serviceWorker.ready;

    const existingSubscription =
      await registration.pushManager.getSubscription();

    if (existingSubscription) {
      setSubscription(existingSubscription);
      return;
    }

    const newSubscription =
      await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey:publicKey,
      });

    setSubscription(newSubscription);

    console.log("Push subscription created");
  } catch (error) {
    console.error("Subscription failed:", error);
  }
}


  return (
    <main style={{ padding: 24 }}>
      <h1>PWA Push Lab</h1>
      <p>Testing background push notifications</p>

      <h2>Service worker status</h2>
      <p>{status}</p>

      <h2>Notification permission</h2>

<p>{permission}</p>

<button
  onClick={requestPermission}
  disabled={permission !== "default"}
  className="bg-blue-500 text-white px-4 py-2 rounded my-2"
>
  Enable notifications
</button>
<br/>

<button
  onClick={sendLocalNotification}
  disabled={
    permission !== "granted" ||
    status !== "Service worker active"
  }
  className="bg-blue-500 text-white px-4 py-2 rounded"

>
  Send test notification
</button>

<h2>Push subscription</h2>

<p>
  {subscription ? "Subscribed" : "Not subscribed"}
</p>

<button
  onClick={subscribeToPush}
  disabled={
    permission !== "granted" ||
    status !== "Service worker active" ||
    subscription !== null
  }
  className="bg-blue-500 text-white px-4 py-2 rounded"

>
  Subscribe to push
</button>
<br/>
<button
  onClick={sendRemoteNotification}
  disabled={!subscription}
  className="bg-blue-500 text-white px-4 py-2 rounded my-2"
>
  Send remote notification
</button>
    </main>
  );
}
