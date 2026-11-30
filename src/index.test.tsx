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

  describe.each([
    ["cuts both strands", { fcut: 1, rcut: 5 }, { bottom: 1, connector: 1, top: 1 }],
    ["nicks the top strand", { fcut: 1 }, { bottom: 0, connector: 0, top: 1 }],
    ["nicks the bottom strand", { rcut: 5 }, { bottom: 1, connector: 0, top: 0 }],
    ["does not cut", {}, { bottom: 0, connector: 0, top: 0 }],
  ])("enzyme that %s", (_, cuts, expectedLines) => {
    const enzymeProps = () => ({
      ...props,
      enzymes: [{ name: "enz", rseq: "CGCATC", ...cuts }],
      testSize: { height: 900, width: 800 },
    });
    const expectedLineCount = expectedLines.top + expectedLines.connector + expectedLines.bottom;

    it("renders its cut lines and label in the linear viewer", () => {
      const { container } = render(<SeqViz {...enzymeProps()} viewer="linear" />);
      expect(container.querySelectorAll(".la-vz-cut-site-highlight")).toHaveLength(1);
      expect(container.querySelectorAll("path.la-vz-cut-site")).toHaveLength(expectedLineCount);
      expect(container.querySelectorAll(".la-vz-cut-site-text")).toHaveLength(1);
      container.querySelectorAll("path.la-vz-cut-site").forEach(line => {
        expect(line.getAttribute("d")).not.toContain("NaN");
      });
    });

    it("renders its cut lines in the circular viewer", () => {
      const { container } = render(<SeqViz {...enzymeProps()} viewer="circular" />);
      const cutSiteRecognitionArc = 1;
      const paths = container.querySelectorAll(".la-vz-circular-cutsites path");
      expect(paths).toHaveLength(cutSiteRecognitionArc + expectedLineCount);
      paths.forEach(path => {
        expect(path.getAttribute("d")).not.toContain("NaN");
      });
    });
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
