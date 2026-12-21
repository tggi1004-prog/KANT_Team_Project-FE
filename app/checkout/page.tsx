"use client";

import { useState } from "react";

export default function CheckoutPage() {
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  return (
    <div>
      <h1>주문서</h1>

      <div>
        <input
          placeholder="받는 사람 이름"
          value={recipientName}
          onChange={(e) => setRecipientName(e.target.value)}
        />
        <input
          placeholder="전화번호"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
        />
        <input
          placeholder="주소"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
        />
      </div>
      {/* 주문 상품 목록 (지금은 가짜 데이터) */}
      <div>{/* 나중에 선택된 cart 아이템들 map */}</div>

      {/* 결제 */}
      <button>결제하기</button>
    </div>
  );
}
