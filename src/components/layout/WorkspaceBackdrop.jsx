export default function WorkspaceBackdrop() {
  return (
    <div className="workspace-backdrop" aria-hidden="true">
      <div className="workspace-daylight" />
      <svg
        className="workspace-hills"
        viewBox="0 0 1400 1600"
        preserveAspectRatio="none"
        fill="none"
      >
        <path
          className="workspace-hill-wash"
          d="M1470 310C1140 180 1230 610 850 690S560 1120-70 1280v400h1540Z"
        />
        <g className="workspace-contours">
          <path d="M1460 210C1040 130 1250 610 830 690S600 1130-60 1280" />
          <path d="M1460 270C1080 190 1290 670 870 750S640 1190-60 1340" />
          <path d="M1460 340C1120 260 1330 740 910 820S680 1260-60 1410" />
        </g>
        <path
          className="workspace-low-hill"
          d="M-70 1510c380-230 600-220 860-110s430 20 680-40v310H-70Z"
        />
      </svg>
    </div>
  );
}
