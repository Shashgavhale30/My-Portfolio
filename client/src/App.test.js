import { render, screen } from "@testing-library/react";
import App from "./App";

test("renders Shashwati Gavhale resume town tour", () => {
  render(<App />);
  expect(screen.getByText(/BIT Wardha & Origin Cottage/i)).toBeInTheDocument();
});
