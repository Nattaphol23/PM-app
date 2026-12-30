"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <main id="main">
      <div className="empty">
        <p>เปิดข้อมูลไม่ได้ กรุณาตรวจอินเทอร์เน็ตแล้วลองใหม่</p>
        <button className="act" style={{ margin: "auto" }} onClick={reset}>
          ลองใหม่
        </button>
      </div>
    </main>
  );
}
