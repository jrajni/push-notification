console.log("Service worker script executed");
self.addEventListener("push", (event) => {
  console.log("Push event received");

  const data = event.data?.json() ?? {};
console.log("Parsed push data:", data);
  event.waitUntil(
    self.registration.showNotification(
      data.title ?? "Push Lab",
      {
        body: data.body ?? "New notification",
      }
    )
  );
});