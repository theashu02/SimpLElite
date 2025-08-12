// import { Button } from "@/components/ui/button";
import PdfExtractor from "./components/PdfExtractor";

export default function Home() {
  return (
    <div className="font-sans flex items-center justify-items-center min-h-screen p-8">
      {/* <Button variant="secondary">NextJS Application</Button> */}
      <PdfExtractor />
    </div>
  );
}
