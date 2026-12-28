type Props = { number: string; primary?: boolean };

export function InvoiceLink({ number, primary = false }: Props) {
  return (
    <a className={primary ? 'button primary' : 'button'} href="./invoice-demo.pdf" download={`Счёт ${number}.pdf`}>
      Скачать счёт, PDF
    </a>
  );
}
