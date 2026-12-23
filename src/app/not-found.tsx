import ErrorScreen from "@/components/ErrorScreen";

export default function NotFound() {
  return <ErrorScreen title="길을 잃었어요" body="찾는 페이지가 없어요. 주소를 다시 확인하거나 처음 화면에서 시작해 주세요." retryHref="/card/new" retryLabel="카드 만들기" />;
}
