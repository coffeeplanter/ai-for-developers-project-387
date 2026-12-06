import { Link } from "react-router-dom";

export function HomePage() {
  return (
    <main>
      <h1>Календарь звонков</h1>
      <p>Сервис записи на звонок: выберите тип встречи и забронируйте свободное время.</p>
      <Link className="cta-button" to="/book">
        Записаться на звонок
      </Link>
    </main>
  );
}
