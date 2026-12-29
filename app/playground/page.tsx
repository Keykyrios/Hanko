import Playground from "@/components/Playground";
import ConnectSnippets from "@/components/ConnectSnippets";

export const metadata = { title: "Playground · Hanko" };

export default function PlaygroundPage() {
  return (
    <>
      <div className="border-b border-sumi/15 bg-gofun">
        <div className="mx-auto max-w-[1400px] px-5 py-10 md:px-10">
          <h1 className="display text-5xl md:text-6xl">Playground</h1>
          <p className="mt-3 max-w-2xl text-lg text-sumi-soft">
            A real chat that goes through the real gateway. Set a budget, send something private, repeat a request, and see Hanko stop it before it reaches the model.
          </p>
        </div>
      </div>
      <Playground />
      <section className="bg-gofun py-16 md:py-24">
        <div className="mx-auto max-w-[1100px] px-5 md:px-10">
          <h2 className="display text-4xl md:text-5xl">Use it from your own code.</h2>
          <p className="mt-3 max-w-2xl text-lg text-sumi-soft">Point any Anthropic client at Hanko. Same requests, same responses, plus a budget, a loop guard and masking.</p>
          <div className="mt-10">
            <ConnectSnippets />
          </div>
        </div>
      </section>
    </>
  );
}
