"use client";

import { useEffect, useState } from "react";

export function Composer({
  name,
  email,
  topics,
}: {
  name: string;
  email: string;
  topics: string[];
}) {
  const [topic, setTopic] = useState("");
  const [draft, setDraft] = useState("");
  useEffect(() => {
    const selected = new URLSearchParams(location.search).get("topic");
    if (selected && topics.includes(selected)) {
      const id = setTimeout(() => setTopic(selected), 0);
      return () => clearTimeout(id);
    }
  }, [topics]);
  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        const body =
          fields.get("message") +
          "\n\n" +
          fields.get("from") +
          "\n" +
          fields.get("email");
        const href =
          "mailto:" +
          email +
          "?subject=" +
          encodeURIComponent(String(fields.get("topic"))) +
          "&body=" +
          encodeURIComponent(body);
        setDraft(href);
        location.href = href;
      }}
    >
      <div className="form-line">
        <span>To</span>
        <strong>{name}</strong>
      </div>
      <label className="form-line">
        From
        <input
          name="from"
          required
          placeholder="Your name"
          autoComplete="name"
        />
      </label>
      <label className="form-line">
        Email
        <input
          name="email"
          type="email"
          required
          placeholder="you@company.com"
          autoComplete="email"
        />
      </label>
      <label className="form-line">
        About
        <select
          name="topic"
          required
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          <option value="" disabled>
            Pick one
          </option>
          {[...topics, "Something else"].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label className="message-field">
        Message
        <textarea
          name="message"
          required
          rows={7}
          placeholder="What you make, what you need, and when you would like it done."
        />
      </label>
      <button className="action" type="submit">
        Open email draft
      </button>
      {draft && (
        <p role="status">
          Finish sending in your email app.{" "}
          <a className="text-link" href={draft}>
            Reopen draft
          </a>
        </p>
      )}
    </form>
  );
}
