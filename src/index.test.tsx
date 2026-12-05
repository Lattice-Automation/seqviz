import "@testing-library/jest-dom";
import { cleanup, fireEvent, render } from "@testing-library/react";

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

  describe("variants", () => {
    const variants = [
      { alt: "CCCCC", end: 2, start: 2 },
      { alt: "", end: 12, start: 10 },
    ];
    const boxes = (container: HTMLElement, selector: string) =>
      Array.from(container.querySelectorAll(selector)).map(r => ({
        stroke: (r as SVGElement).style.stroke,
        width: Number(r.getAttribute("width")),
        x: Number(r.getAttribute("x")),
      }));
    const variantProps = () => ({
      ...props,
      testSize: { height: 900, width: 800 },
      variants,
      viewer: "linear" as const,
    });
    const indexLabels = (container: HTMLElement) =>
      Array.from(container.querySelectorAll(".la-vz-index-tick-label")).map(l => l.textContent);

    it("marks each edit with a red box for removed bases and a green box for inserted bases", () => {
      const { container, getAllByTestId } = render(<SeqViz {...variantProps()} />);

      const shown = getAllByTestId("la-vz-seq")
        .map(s => s.textContent)
        .join("");
      expect(shown).toEqual(props.seq.slice(0, 2) + "CCCCC" + props.seq.slice(2));

      const [nothingRemoved, removed] = boxes(container, ".la-vz-variant-removed");
      expect(nothingRemoved.width).toEqual(0);
      const [inserted] = boxes(container, ".la-vz-variant-inserted");
      expect(removed.stroke).toEqual("rgb(200, 0, 0)");
      expect(inserted.stroke).toEqual("rgb(0, 150, 0)");
      expect(inserted.width / removed.width).toBeCloseTo(5 / 2);
      expect(removed.x / inserted.x).toBeCloseTo(15 / 2);

      const strikes = Array.from(container.querySelectorAll(".la-vz-variant-strike")).map(s => s.getAttribute("d"));
      expect(strikes).toHaveLength(2);
      strikes.forEach(strike => expect(strike).toMatch(new RegExp(`^M ${removed.x} \\S+ h ${removed.width}$`)));
    });

    it("keeps the index row relative to the original sequence", () => {
      const { container: original } = render(<SeqViz {...variantProps()} variants={[]} />);
      const { container: edited } = render(<SeqViz {...variantProps()} />);

      expect(indexLabels(edited)).toEqual(indexLabels(original));
    });

    it("marks each edit and counts the original sequence in the circular viewer", () => {
      const { container } = render(<SeqViz {...variantProps()} viewer="circular" />);

      expect(container.querySelectorAll("path.la-vz-variant-removed")).toHaveLength(1);
      expect(container.querySelectorAll("path.la-vz-variant-inserted")).toHaveLength(1);
      expect(container.querySelector(".la-vz-viewer-circular")?.textContent).toContain(`${props.seq.length} bp`);
    });

    it("reports selections relative to the original sequence", () => {
      const onSelection = jest.fn();
      const { container } = render(
        <SeqViz {...variantProps()} annotations={[{ end: 30, name: "after", start: 20 }]} onSelection={onSelection} />,
      );

      fireEvent.mouseDown(container.querySelector(".la-vz-annotation") as Element);

      expect(onSelection).toHaveBeenLastCalledWith(expect.objectContaining({ end: 30, start: 20 }));
    });

    it.each(["linear", "circular"] as const)(
      "selects an edit's original range when it's clicked in the %s viewer",
      viewer => {
        const onSelection = jest.fn();
        const { container } = render(<SeqViz {...variantProps()} viewer={viewer} onSelection={onSelection} />);

        fireEvent.mouseDown(container.querySelector('[id="variant-1-10-12"]') as Element);
        expect(onSelection).toHaveBeenLastCalledWith(
          expect.objectContaining({
            end: 12,
            name: `Deletion of 11-12: ${props.seq.slice(10, 12)}`,
            start: 10,
            type: "VARIANT",
          }),
        );

        fireEvent.mouseDown(container.querySelector('[id="variant-0-2-2"]') as Element);
        expect(onSelection).toHaveBeenLastCalledWith(
          expect.objectContaining({ end: 2, name: "Insertion after 2: CCCCC", start: 2, type: "VARIANT" }),
        );
      },
    );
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
