class ErrorHandler extends Error {
  constructor(
    public override message: string,
    public statusCode: number
  ) {
    super(message);
    this.name = "ErrorHandler";
  }
}

export default ErrorHandler;
