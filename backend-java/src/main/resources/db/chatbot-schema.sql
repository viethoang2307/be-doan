-- Reference schema for the Java chatbot bounded context.
-- Current local development uses JPA ddl-auto=update; use this file as the
-- review/migration target before switching production to Flyway or Liquibase.

create table if not exists analysis_sessions (
    id bigserial primary key,
    user_id bigint not null references users(id),
    dataset_id bigint,
    session_name varchar(255) not null,
    status varchar(30) not null,
    duckdb_table_name varchar(255) not null,
    created_at timestamp not null,
    updated_at timestamp
);

create table if not exists chat_messages (
    id bigserial primary key,
    session_id bigint not null references analysis_sessions(id),
    role varchar(20) not null,
    content text not null,
    answer text,
    sql_query text,
    data_json text,
    chart_json text,
    execution_time_ms bigint,
    created_at timestamp not null,
    updated_at timestamp
);

create index if not exists idx_analysis_sessions_user_created
    on analysis_sessions(user_id, created_at desc);

create index if not exists idx_chat_messages_session_created
    on chat_messages(session_id, created_at);

create index if not exists idx_analysis_sessions_user_table
    on analysis_sessions(user_id, duckdb_table_name);
