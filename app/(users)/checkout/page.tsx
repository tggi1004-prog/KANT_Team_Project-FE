"use client";

import Image from "next/image";
import { useState } from "react";
import { useCart } from "@/components/cart/CartProvider";
import { getBenefitStatus } from "@/lib/benefit";
import { CreditCard, Truck, Wallet } from "lucide-react";
import Script from "next/script";
import Link from "next/link";
import { placeOrder } from "./actions";
import { useRouter } from "next/navigation";

// 다음 우편번호 서비스 스크립트가 window에 추가하는 값
type DaumWindow = Window &
  typeof globalThis & {
    daum: {
      Postcode: new (options: {
        oncomplete: (result: { zonecode: string; address: string }) => void;
      }) => { open: () => void };
    };
  };

export default function CheckoutPage() {
  const { carts, selectedTotal, removeFromCart, removeSelected } = useCart();
  const { discount, payable } = getBenefitStatus(selectedTotal);
  const orderItems = carts.filter((item) => item.selected);
  const [recipientName, setRecipientName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [zipCode, setZipCode] = useState("");
  const [detailAddress, setDetailAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("card");
  const [requestId] = useState(crypto.randomUUID());
  const router = useRouter();

  const [isPaying, setPaying] = useState(false);

  const canSubmit =
    orderItems.length > 0 &&
    recipientName.trim() !== "" &&
    phone.trim() !== "" &&
    address.trim() !== "" &&
    zipCode.trim() !== "";

  function handleAddressSearch() {
    new (window as DaumWindow).daum.Postcode({
      oncomplete: function (result) {
        setZipCode(result.zonecode);
        setAddress(result.address);
      },
    }).open();
  }

  function handleRemoveAll() {
    const confirmed = window.confirm("주문 상품을 모두 삭제할까요?");
    if (confirmed) {
      removeSelected();
    }
  }

  async function handlePayment() {
    if (!canSubmit) return;
    const method = paymentMethod === "card" ? "신용카드" : "간편결제";
    const amount = payable.toLocaleString("ko-KR");
    const confirmed = window.confirm(
      `${method}로 ${amount}원 모의 결제를 진행할까요?\n실제 청구는 없어요.`,
    );
    if (confirmed) {
      const items = orderItems.map((item) => ({
        product_id: item.id,
        quantity: item.quantity,
      }));
      setPaying(true);
      const result = await placeOrder(
        recipientName,
        phone,
        `${address} ${detailAddress}`,
        items,
        requestId,
        payable,
      );
      if ("error" in result) {
        setPaying(false);
        window.alert(result.error);
        return;
      }
      removeSelected();
      router.push(`/orders/${result.orderId}/complete`);
    }
  }

  return (
    <div className="flex-1 flex flex-col">
      <Script src="https://t1.kakaocdn.net/mapjsapi/bundle/postcode/prod/postcode.v2.js" />

      <div className="max-w-6xl mx-auto p-8 ">
        <h1 className="flex items-center gap-2 text-3xl font-bold text-primary">
          <CreditCard size={32} />
          주문/결제
        </h1>
        <p className="mt-1 text-sm font-bold text-primary">
          주문 내용을 확인하고 결제를 진행해 주세요
        </p>
        {isPaying ? (
          <div className="flex flex-col items-center mt-6">
            <Image
              src="/images/ui/payment-processing.webp"
              alt="결제 중입니다."
              width={1254}
              height={1254}
              className="w-80 h-auto mix-blend-multiply"
            />
          </div>
        ) : orderItems.length === 0 ? (
          <div className="flex flex-col items-center mt-6 bg-card border border-border rounded-xl shadow-sm">
            <Image
              src="/images/ui/no-results.webp"
              alt="빈 상자와 돋보기"
              width={1254}
              height={1254}
              className="w-40 h-auto mix-blend-multiply"
            />
            <p>주문할 상품이 없습니다.</p>
          </div>
        ) : (
          <div className="flex gap-10 items-start mt-6">
            <div className="flex-1 space-y-4">
              <div className="bg-card border border-border rounded-xl p-2 px-4  shadow-sm">
                <h2 className="bg-muted/40 border-b border-border -mx-4 -mt-2 px-4 py-3 mb-2 text-xl font-bold rounded-t-xl flex justify-between items-center">
                  주문 상품 ({orderItems.length}개)
                  <button
                    type="button"
                    onClick={handleRemoveAll}
                    className="underline text-sm"
                  >
                    전체 삭제
                  </button>
                </h2>
                <div className="max-h-80 overflow-y-auto pr-5 font-semibold">
                  {orderItems.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center gap-4 py-2 border-b border-border last:border-b-0"
                    >
                      <div className="w-20 relative aspect-square rounded-2xl overflow-hidden">
                        {item.image_url ? (
                          <Image
                            src={item.image_url}
                            alt={item.name}
                            fill
                            className="object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                            이미지 없음
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <Link
                          href={`/products/${item.id}`}
                          className="hover:underline"
                        >
                          {item.name}
                        </Link>
                        <p className="text-sm text-muted-foreground font-normal">
                          수량 {item.quantity}개
                        </p>
                      </div>
                      <span className="w-24 text-right">
                        {(item.price * item.quantity).toLocaleString()}원
                      </span>
                      <button
                        className="text-stone-600"
                        onClick={() => removeFromCart(item.id)}
                      >
                        X
                      </button>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-2 px-4 shadow-sm">
                <h2 className="flex items-center gap-2 bg-muted/40 border-b border-border -mx-4 -mt-2 px-4 py-3 mb-2 text-xl font-bold rounded-t-xl">
                  <Truck size={24} />
                  배송 정보
                </h2>
                <label className="grid grid-cols-[100px_1fr] items-center gap-3 mb-3">
                  <span className="text-sm font-semibold">
                    받으시는 분 <span className="text-red-500">*</span>
                  </span>
                  <input
                    placeholder="이름"
                    value={recipientName}
                    maxLength={30}
                    onChange={(e) => setRecipientName(e.target.value)}
                    className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </label>
                <label className="grid grid-cols-[100px_1fr] items-center gap-3 mb-3">
                  <span className="text-sm font-semibold">
                    연락처 <span className="text-red-500">*</span>
                  </span>
                  <input
                    type="tel"
                    placeholder="010-1234-5678"
                    value={phone}
                    maxLength={20}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                    required
                  />
                </label>
                <div className="grid grid-cols-[100px_1fr] items-start gap-3 mb-3">
                  <span className="text-sm font-semibold">
                    주소 <span className="text-red-500">*</span>
                  </span>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        placeholder="우편번호"
                        aria-label="우편번호"
                        value={zipCode}
                        onChange={(e) => setZipCode(e.target.value)}
                        className="w-1/2 border border-border rounded-lg px-3 py-2 text-sm"
                      />
                      <button
                        type="button"
                        onClick={handleAddressSearch}
                        className="bg-primary text-white rounded-lg px-4 py-2 text-sm"
                      >
                        검색
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        placeholder="기본 주소"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                        required
                      />
                    </div>
                    <input
                      placeholder="상세 주소"
                      value={detailAddress}
                      maxLength={100}
                      onChange={(e) => setDetailAddress(e.target.value)}
                      className="w-full border border-border rounded-lg px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>
              <div className="bg-card border border-border rounded-xl p-2 px-4 shadow-sm">
                <h2 className="flex items-center gap-2 bg-muted/40 border-b border-border -mx-4 -mt-2 px-4 py-3 mb-2 text-xl font-bold rounded-t-xl">
                  <CreditCard size={24} />
                  결제 수단
                </h2>
                <label className="flex items-center gap-4 border border-border rounded-xl px-4 py-3 mb-2 cursor-pointer has-checked:border-primary has-checked:bg-primary/5 transition-colors">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={paymentMethod === "card"}
                    onChange={() => setPaymentMethod("card")}
                    className="accent-emerald-900"
                  />
                  <CreditCard size={22} />
                  <span className="font-semibold">신용카드</span>
                </label>
                <label className="flex items-center gap-4 border border-border rounded-xl px-4 py-3 mb-2 cursor-pointer has-checked:border-primary has-checked:bg-primary/5 transition-colors">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="easy"
                    checked={paymentMethod === "easy"}
                    onChange={() => setPaymentMethod("easy")}
                    className="accent-emerald-900"
                  />
                  <Wallet size={22} />
                  <span className="font-semibold">간편결제</span>
                  <span className="ml-auto text-sm text-muted-foreground">
                    네이버페이 · 카카오페이 등
                  </span>
                </label>
              </div>
            </div>
            <div className="w-80 bg-card border border-border rounded-xl p-2 px-4 shadow-sm ">
              <h2 className="bg-muted/40 border-b border-border -mx-4 -mt-2 px-4 py-3 mb-2 text-xl font-bold rounded-t-xl">
                결제 금액
              </h2>
              <div className="mb-3 flex items-center justify-between pt-2">
                <span>상품 금액</span>
                <span>{selectedTotal.toLocaleString()}원</span>
              </div>
              {discount > 0 && (
                <div className="mb-3 flex items-center justify-between pt-2 font-semibold text-primary">
                  <span>혜택 할인</span>
                  <span>-{discount.toLocaleString()}원</span>
                </div>
              )}
              <div className="mb-3 flex items-center justify-between pt-2">
                <span>배송비</span>
                <span>0원</span>
              </div>
              <div className="border-t border-border flex items-center justify-between pt-2 text-lg font-bold text-primary">
                <span>합계</span>
                <span>{payable.toLocaleString()}원</span>
              </div>
              {/* 결제 */}

              <button
                type="button"
                onClick={handlePayment}
                disabled={!canSubmit || isPaying}
                className="mt-4 block w-full text-center bg-primary disabled:bg-gray-300  text-white rounded-lg py-3"
              >
                {isPaying
                  ? "결제 중..."
                  : `${payable.toLocaleString()}원 결제하기`}
              </button>
            </div>
          </div>
        )}
      </div>
      <Image
        src="/images/ui/checkout.webp"
        alt="장식 이미지"
        width={2172}
        height={390}
        className="w-full h-auto mt-auto mix-blend-multiply"
      />
    </div>
  );
}
