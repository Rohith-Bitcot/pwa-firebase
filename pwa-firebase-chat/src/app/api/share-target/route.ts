import { NextRequest, NextResponse } from "next/server";

const sharedContentStore = new Map<string, any>();

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const title = formData.get("title") as string | null;
    const text = formData.get("text") as string | null;
    const url = formData.get("url") as string | null;

    const mediaFiles = formData.getAll("media");

    console.log("Raw media files from formData:", {
      count: mediaFiles.length,
      types: mediaFiles.map((f) => typeof f),
      isFile: mediaFiles.map((f) => f && typeof f === "object" && "size" in f),
    });

    const validMediaFiles = mediaFiles.filter(
      (file) =>
        file &&
        typeof file === "object" &&
        "size" in file &&
        "type" in file &&
        "name" in file &&
        (file as File).size > 0
    ) as File[];

    console.log("Share target POST received:", {
      totalMediaFiles: mediaFiles.length,
      validMediaCount: validMediaFiles.length,
      title,
      text,
      url,
    });

    const processedFiles = [];
    let primaryContentType: "image" | "video" | "audio" | "text" = "text";

    if (validMediaFiles.length > 0) {
      for (const media of validMediaFiles) {
        const buffer = await media.arrayBuffer();
        const base64 = Buffer.from(buffer).toString("base64");
        const fileData = `data:${media.type};base64,${base64}`;

        let contentType: "image" | "video" | "audio" | "text" = "text";

        if (media.type.startsWith("image/")) {
          contentType = "image";
        } else if (media.type.startsWith("video/")) {
          contentType = "video";
        } else if (media.type.startsWith("audio/")) {
          contentType = "audio";
        }

        if (processedFiles.length === 0) {
          primaryContentType = contentType;
        }

        processedFiles.push({
          fileData,
          fileName: media.name,
          mimeType: media.type,
          contentType,
          size: buffer.byteLength,
        });

        console.log("Media processed:", {
          type: contentType,
          fileName: media.name,
          size: buffer.byteLength,
        });
      }
    }

    const shareId = `share_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 9)}`;

    const sharedData = {
      hasMedia: processedFiles.length > 0,
      mediaType: primaryContentType,
      files: processedFiles,
      fileCount: processedFiles.length,
      fileData: processedFiles.length > 0 ? processedFiles[0].fileData : null,
      fileName: processedFiles.length > 0 ? processedFiles[0].fileName : null,
      mimeType: processedFiles.length > 0 ? processedFiles[0].mimeType : null,
      title,
      text,
      url,
      timestamp: Date.now(),
    };

    sharedContentStore.set(shareId, sharedData);

    console.log(
      "Share data stored with ID:",
      shareId,
      "Files:",
      processedFiles.length
    );

    setTimeout(() => {
      sharedContentStore.delete(shareId);
      console.log("Share data expired:", shareId);
    }, 5 * 60 * 1000);

    const redirectPath = `/share-target?shareId=${shareId}`;

    console.log("Redirecting to:", redirectPath);

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta http-equiv="refresh" content="0;url=${redirectPath}">
          <script>
            // Use relative path for redirect
            window.location.href = '${redirectPath}';
          </script>
        </head>
        <body>
          <p>Processing share...</p>
        </body>
      </html>
    `;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html",
      },
    });
  } catch (error) {
    console.error("Error handling share target:", error);

    const redirectPath = "/share-target";

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta http-equiv="refresh" content="0;url=${redirectPath}">
          <script>
            window.location.href = '${redirectPath}';
          </script>
        </head>
        <body>
          <p>Redirecting...</p>
        </body>
      </html>
    `;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html",
      },
    });
  }
}

export async function GET(request: NextRequest) {
  const shareId = request.nextUrl.searchParams.get("shareId");

  console.log("GET request for shareId:", shareId);

  if (shareId) {
    if (sharedContentStore.has(shareId)) {
      const data = sharedContentStore.get(shareId);
      console.log("Returning share data for:", shareId);
      return NextResponse.json(data);
    } else {
      return NextResponse.json(
        { error: "Share not found. Please check IndexedDB." },
        { status: 404 }
      );
    }
  }

  const title = request.nextUrl.searchParams.get("title");
  const text = request.nextUrl.searchParams.get("text");
  const url = request.nextUrl.searchParams.get("url");

  if (title || text || url) {
    const shareId = `share_${Date.now()}_${Math.random()
      .toString(36)
      .substring(2, 9)}`;
    const sharedData = {
      hasMedia: false,
      mediaType: "text" as const,
      fileData: null,
      fileName: null,
      mimeType: null,
      title,
      text,
      url,
      timestamp: Date.now(),
    };

    sharedContentStore.set(shareId, sharedData);
    console.log("Text share data stored:", shareId);

    setTimeout(() => {
      sharedContentStore.delete(shareId);
    }, 5 * 60 * 1000);

    const redirectPath = `/share-target?shareId=${shareId}`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta http-equiv="refresh" content="0;url=${redirectPath}">
          <script>
            window.location.href = '${redirectPath}';
          </script>
        </head>
        <body>
          <p>Processing...</p>
        </body>
      </html>
    `;

    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html",
      },
    });
  }

  const redirectPath = "/share-target";

  console.log("No share data, redirecting to:", redirectPath);

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta http-equiv="refresh" content="0;url=${redirectPath}">
        <script>
          window.location.href = '${redirectPath}';
        </script>
      </head>
      <body>
        <p>Redirecting...</p>
      </body>
    </html>
  `;

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html",
    },
  });
}
