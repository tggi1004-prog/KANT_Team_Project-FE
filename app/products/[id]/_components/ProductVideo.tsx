import { ExternalLink, SquarePlay } from "lucide-react";

// DB에 정의되어 있는 추천 영상 타입
import type { RecommendVideo } from "@/types/db";

type Props = {
  videos: RecommendVideo[];
  description: string;
};

// 유튜브 주소에서 영상 고유 ID를 추출하는 함수
function getYoutubeId(url: string): string | null {
  try {
    // 전달받은 문자열을 URL 객체로 변환
    const parsedUrl = new URL(url);

    // 영상 ID를 저장할 변수
    let videoId: string | null = null;

    // HTTPS 유튜브 주소만 사용
    if (parsedUrl.protocol !== "https:") return null;

    // 유튜브 단축 주소 처리
    // 예시 https://youtu.be/영상ID
    if (parsedUrl.hostname === "youtu.be") {
      videoId = parsedUrl.pathname.split("/")[1];
    }

    // 유튜브 일반 주소 및 쇼츠 주소 처리
    if (
      parsedUrl.hostname === "www.youtube.com" ||
      parsedUrl.hostname === "youtube.com" ||
      parsedUrl.hostname === "m.youtube.com"
    ) {
      // 일반 유튜브 영상 주소
      if (parsedUrl.pathname === "/watch") {
        videoId = parsedUrl.searchParams.get("v");
      }

      // 유튜브 쇼츠 영상 주소
      if (parsedUrl.pathname.startsWith("/shorts/")) {
        videoId = parsedUrl.pathname.split("/")[2];
      }

      // 유튜브 임베드 영상 주소
      if (parsedUrl.pathname.startsWith("/embed/")) {
        videoId = parsedUrl.pathname.split("/")[2];
      }
    }

    // 유튜브 영상 ID 형식 검증
    if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return null;
    return videoId;
  } catch {
    // 올바르지 않은 URL이 전달된 경우 처리
    return null;
  }
}

export default function ProductVideo({ videos, description }: Props) {
  // 영상별 고유 ID를 추출하고 사용할 수 없는 주소는 제외
  const playableVideos = videos
    .map((video) => ({ ...video, videoId: getYoutubeId(video.url) }))
    .filter((video) => video.videoId !== null);

  // 유효한 영상 주소가 없으면 상품 설명 표시
  if (playableVideos.length === 0) {
    return (
      <div>
        <h2 className="mb-5 font-title text-2xl font-bold">상품 상세 정보</h2>
        <p className="whitespace-pre-line leading-8">
          {description.trim() || "등록된 상품 설명이 없습니다."}
        </p>
      </div>
    );
  }

  return (
    <section>
      {/* 추천 영상 영역 제목 */}
      <div className="mb-8 flex items-center gap-3">
        <SquarePlay size={30} className="text-secondary" />
        <h2 className="font-title text-2xl font-bold">추천 영상</h2>
      </div>

      {/* 추천 영상이 여러 개인 경우 반복하여 표시 */}
      <div className="flex flex-col gap-10">
        {playableVideos.map((video) => (
          <article
            key={video.url}
            className="grid items-center gap-6 md:grid-cols-2"
          >
            {/* 일반 영상과 쇼츠의 화면 비율을 구분 */}
            <div
              className={`mx-auto w-full overflow-hidden rounded-xl bg-black ${
                video.platform === "youtube_shorts"
                  ? "aspect-[9/16] max-w-72"
                  : "aspect-video"
              }`}
            >
              {/* 유튜브 영상 재생 영역 */}
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${video.videoId}`}
                title={video.title || "상품 추천 영상"}
                className="h-full w-full border-0"
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>

            {/* 영상 관련 정보 */}
            <div className="flex min-w-0 flex-col items-start gap-4">
              {/* 영상 플랫폼 구분 */}
              <span className="rounded-md bg-muted px-3 py-1 text-sm font-semibold text-secondary">
                {video.platform === "youtube_shorts"
                  ? "YouTube Shorts"
                  : "YouTube"}
              </span>

              {/* 영상 제목 */}
              <h3 className="text-xl font-bold leading-relaxed break-keep">
                {video.title || "상품 추천 영상"}
              </h3>

              {/* 영상을 제작한 채널 이름 */}
              <p className="text-muted-foreground">
                채널명{" "}
                <span className="font-semibold text-foreground">
                  {video.channel || "채널 정보 없음"}
                </span>
              </p>

              {/* 상품 추천 영상 원본 주소 */}
              <a
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="max-w-full break-all text-sm text-primary underline underline-offset-4"
              >
                {video.url}
              </a>

              {/* 외부 유튜브 페이지로 이동 */}
              <a
                href={video.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-md bg-secondary px-5 py-3 font-semibold text-secondary-foreground hover:bg-secondary/90"
              >
                유튜브에서 보기
                <ExternalLink size={17} />
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
