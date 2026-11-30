import "@testing-library/jest-dom";
import { cleanup, render } from "@testing-library/react";

import * as React from "react";

import { SeqViz } from ".";
import demoPart from "./demoPart";

const props = {
  annotations: [
    {
      end: 10,
      name: "ann_1",
      start: 0,
    },
  ],
  name: "test_part",
  seq: "ATGGTAGTTAGATAGGGATACCGATAGACTTGAGAGATACCGCATCTATTTACGACCAGCGAGCAG",
  testSize: { height: 900, width: 800 },
};

describe("SeqViz rendering (React)", () => {
  afterEach(() => cleanup());

  it("renders", () => {
    const { getAllByTestId } = render(<SeqViz {...props} />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-container")).toHaveLength(1);

    // renders full sequence
    const seqs = getAllByTestId("la-vz-seq");
    const seq = seqs.map(s => s.textContent).join("");
    expect(seq).toEqual(props.seq);
  });

  it("renders with linear viewer only", () => {
    const { getAllByTestId, getByTestId } = render(<SeqViz {...props} viewer="linear" />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();

    expect(getByTestId("la-vz-viewer-linear")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-linear")).toHaveLength(1);
  });

  it("renders with circular viewer only", () => {
    const { getAllByTestId, getByTestId } = render(<SeqViz {...props} viewer="circular" />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();

    expect(getByTestId("la-vz-viewer-circular")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-circular")).toHaveLength(1);
  });

  it("renders with Genbank file string input", async () => {
    const { getAllByTestId } = render(<SeqViz {...props} file={demoPart} />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-container")).toHaveLength(1);

    // Verify the file's sequence is rendered.
    // The linear viewer will cut off the end, this is just the prefix

    const seqs = getAllByTestId("la-vz-seq");
    const seq = seqs.map(s => s.textContent).join("");
    expect(seq).toContain("ttgacagcta");
  });

  it("renders with an Amino Acid sequence", () => {
    const aaSeq =
      "MSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLPVPWPTLVTTFSYGVQCFSRYPDHMKQHDFFKSAMPEGYVQERTIFFKDDGDNHYLSTQSALSKDPNEKRDHMVLLEFVTAAGITHGMDELYK*";

    const { getAllByTestId, getByTestId } = render(<SeqViz {...props} seq={aaSeq} viewer="linear" />);
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getByTestId("la-vz-viewer-linear")).toBeTruthy();
    expect(getAllByTestId("la-vz-viewer-linear")).toHaveLength(1);

    const seqs = getAllByTestId("la-vz-linear-aa-translation");
    const seq = seqs.map(s => s.textContent).join("");
    expect(seq.length).toBeGreaterThan(0);
    expect(aaSeq).toContain(seq);
  });

  it("renders with an externally set Selection prop", () => {
    const { getAllByTestId } = render(
      <SeqViz
        {...props}
        selection={{ end: 15, start: 1 }}
        seq="MSKGEELFTGVVPILVELDGDVNGHKFSVSGEGEGDATYGKLTLKFICTTGKLPVPWPTLVTTFSYGVQCFSRYPDHMKQHDRAEVK"
        viewer="linear"
      />,
    );
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();
    expect(getAllByTestId("la-vz-selection-block")).toBeTruthy();
    expect(getAllByTestId("la-vz-selection-edge")).toHaveLength(1);
  });

  // https://github.com/Lattice-Automation/seqviz/issues/203
  it("renders a distinct compSeq", () => {
    const seq = "ATGC";
    const compSeq = "00TA";

    const { getAllByTestId } = render(
      <SeqViz {...props} compSeq={compSeq} selection={{ end: 15, start: 1 }} seq={seq} viewer="linear" />,
    );
    expect(getAllByTestId("la-vz-seqviz")).toBeTruthy();

    const seqValue = getAllByTestId("la-vz-seq")
      .map(s => s.textContent)
      .join("");
    const compSeqValue = getAllByTestId("la-vz-comp-seq")
      .map(s => s.textContent)
      .join("");

    expect(seqValue).toEqual(seq);
    expect(compSeqValue).toEqual(compSeq);
  });

  describe("annotation placement", () => {
    const renderPlacement = (placement?: "above" | "below") => {
      const { container } = render(
        <SeqViz
          {...{
            ...props,
            annotations: [{ end: 30, name: "ann", placement, start: 10 }],
            testSize: { height: 900, width: 800 },
            viewer: "linear" as const,
          }}
        />,
      );
      const translateY = (selector: string) =>
        Number(
          /translate\(0, (-?[\d.]+)\)/.exec(container.querySelector(selector)?.getAttribute("transform") || "")?.[1],
        );
      const rendered = {
        annotationY: translateY(".la-vz-linear-annotation-row"),
        blockHeight: container.querySelector(".la-vz-seqblock")?.getAttribute("height"),
        seqY: translateY('[data-testid="la-vz-seq"]'),
      };
      cleanup();
      return rendered;
    };

    it("renders annotations below the sequence by default and with placement below", () => {
      [undefined, "below" as const].forEach(placement => {
        const { annotationY, seqY } = renderPlacement(placement);
        expect(annotationY).toBeGreaterThan(seqY);
      });
    });

    it("renders annotations above the sequence with placement above, in the same block height", () => {
      const above = renderPlacement("above");
      const below = renderPlacement("below");

      expect(above.annotationY).toBeLessThan(above.seqY);
      expect(above.blockHeight).toEqual(below.blockHeight);
    });
  });

  it("re-renders a named empty sequence without an update loop", () => {
    const { container, rerender } = render(<SeqViz name="draft" seq="" viewer="linear" />);
    rerender(<SeqViz name="draft" seq="" viewer="linear" />);
    expect(container.querySelector(".la-vz-seqviz")).toBeTruthy();
  });

  it("re-renders an empty non-DNA sequence without an update loop", () => {
    const { container, rerender } = render(<SeqViz seq="" seqType="rna" viewer="linear" />);
    rerender(<SeqViz seq="" seqType="rna" viewer="linear" />);
    expect(container.querySelector(".la-vz-seqviz")).toBeTruthy();
  });
});
