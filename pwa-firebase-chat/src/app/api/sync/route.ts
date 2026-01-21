import { NextRequest, NextResponse } from "next/server";

let information: any[] = [];
let nextId = 1;

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "ping") {
    return NextResponse.json({ success: true, message: "Pong" });
  }

  if (action === "fetch") {
    return NextResponse.json({
      success: true,
      information: information,
      timestamp: new Date().toISOString(),
    });
  }

  return NextResponse.json({ success: true, information });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    if (!body.title || (!body.amount && body.amount !== 0) || !body.category) {
      return NextResponse.json(
        { success: false, error: "Missing required fields" },
        { status: 400 }
      );
    }

    await new Promise((resolve) => setTimeout(resolve, 500));

    const newData = {
      id: nextId++,
      ...body,
      synced: true,
      syncedAt: new Date().toISOString(),
    };

    information.push(newData);

    return NextResponse.json({
      success: true,
      data: newData,
      message:
        body.category === "Health"
          ? "Health information synced successfully"
          : "Information synced successfully",
    });
  } catch (error) {
    console.error("Sync error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID required" },
        { status: 400 }
      );
    }

    information = information.filter((item) => item.id !== parseInt(id));

    return NextResponse.json({
      success: true,
      message: "Information deleted",
    });
  } catch (error) {
    console.error("Delete error:", error);
    return NextResponse.json(
      { success: false, error: "Internal server error" },
      { status: 500 }
    );
  }
}
