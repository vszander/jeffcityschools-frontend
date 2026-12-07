const streamCustomerCode = import.meta.env.VITE_CLOUDFLARE_STREAM_CUSTOMER_CODE;
const testVideoId = "feb6c82563e261df0a3773626cbfd930";

// Add additional approved ToonBee clips here as they become available.
// Cloudflare Stream's dashboard URL is for managing a video, not its playback file.
const testPlaybackUrl = import.meta.env.VITE_DRAGONBALL_TEST_VIDEO_MP4_URL || (
  streamCustomerCode
    ? `https://customer-${streamCustomerCode}.cloudflarestream.com/${testVideoId}/downloads/default.mp4`
    : ""
);

const testThumbnailUrl = streamCustomerCode
  ? `https://customer-${streamCustomerCode}.cloudflarestream.com/${testVideoId}/thumbnails/thumbnail.jpg?height=360`
  : "/images/dragonball-engineering-logo.png";

export const dragonballVideos = [
  {
    id: testVideoId,
    title: "DragonBall: How to Play",
    description: "ToonBee introduction and game rules",
    playbackUrl: testPlaybackUrl,
    thumbnailUrl: testThumbnailUrl,
    managementUrl:
      "https://dash.cloudflare.com/f25af22568b85e7466a146cab07c4ad5/stream/videos/feb6c82563e261df0a3773626cbfd930",
  },
];
