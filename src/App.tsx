import { useState } from 'react';
import './App.css';

interface Task {
  id: number;
  title: string;
  completed: boolean;
}

function App() {
  const [tasks, setTasks] = useState<Task[]>([
    { id: 1, title: 'نصب Vite و اجرای پروژه', completed: true },
    { id: 2, title: 'تحویل تمرین برنامه‌سازی وب', completed: false },
  ]);
  const [input, setInput] = useState<string>('');

  // اضافه کردن کار جدید (با کلیک یا زدن Enter)
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault(); // جلوگیری از رفرش شدن صفحه هنگام ارسال فرم
    const trimmed = input.trim();
    if (!trimmed) return;

    const newTask: Task = {
      id: Date.now(),
      title: trimmed,
      completed: false,
    };

    setTasks([...tasks, newTask]);
    setInput('');
  };

  // تغییر وضعیت انجام‌شده / نشده
  const toggleTask = (id: number) => {
    setTasks(
      tasks.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task
      )
    );
  };

  // حذف یک کار از لیست
  const deleteTask = (id: number) => {
    setTasks(tasks.filter((task) => task.id !== id));
  };

  const completedCount = tasks.filter((t) => t.completed).length;

  return (
    <div className="container" dir="rtl">
      <h1>لیست کارهای من</h1>
      <p className="stats">
        انجام‌شده: {completedCount} از {tasks.length}
      </p>

      <form onSubmit={handleAddTask} className="task-form">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="کار جدید بنویس و Enter بزن..."
        />
        <button type="submit">اضافه کن</button>
      </form>

      {tasks.length === 0 ? (
        <p className="empty">هیچ کاری در لیست نیست.</p>
      ) : (
        <ul className="task-list">
          {tasks.map((task) => (
            <li key={task.id} className={task.completed ? 'done' : ''}>
              <label>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleTask(task.id)}
                />
                <span>{task.title}</span>
              </label>
              <button
                className="delete-btn"
                onClick={() => deleteTask(task.id)}
              >
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default App;