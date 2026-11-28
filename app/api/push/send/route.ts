
import * as webpush from "web-push";


export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return Response.json(
      { success: false },
      { status: 403 }
    );
  }

  try {
    const subscription = await request.json();

    if (
      typeof subscription?.endpoint !== "string" ||
      typeof subscription?.keys?.p256dh !== "string" ||
      typeof subscription?.keys?.auth !== "string"
    ) {
      return Response.json(
        { success: false, message: "Invalid subscription" },
        { status: 400 }
      );
    }

    const endpoint = new URL(subscription.endpoint);

    if (endpoint.origin !== "https://fcm.googleapis.com") {
      return Response.json(
        { success: false, message: "Unsupported test endpoint" },
        { status: 400 }
      );
    }

    const publicKey =
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

    const privateKey =
      process.env.VAPID_PRIVATE_KEY;

    const subject =
      process.env.VAPID_SUBJECT;

    if (!publicKey || !privateKey || !subject) {
      throw new Error("VAPID configuration is missing");
    }

    webpush.setVapidDetails(
      subject,
      publicKey,
      privateKey
    );

    const payload = JSON.stringify({
      title: "PWA Push Lab",
      body: "Hello from our Next.js backend!",
    });

    const result = await webpush.sendNotification(
      subscription,
      payload
    );

    return Response.json({
      success: true,
      statusCode: result.statusCode,
    });
  } catch (error) {
    console.error(
      "Push failed:",
      error instanceof Error ? error.name : "Unknown error"
    );

    return Response.json(
      { success: false, message: "Push delivery failed" },
      { status: 500 }
    );
  }
}
