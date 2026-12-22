create table if not exists accounts(id serial primary key,email text unique not null,ci text unique not null,hash text,profile jsonb not null);
create table if not exists sessions(token text primary key,uid int references accounts,expires timestamptz default now()+interval '14 days');
create table if not exists jobs(id serial primary key,owner int references accounts,data jsonb not null);
create table if not exists requests(id serial primary key,job int references jobs,worker int references accounts,status text default 'pending',closed timestamptz,unique(job,worker));
create table if not exists messages(id serial primary key,rid int references requests on delete cascade,author int references accounts,body text,created timestamptz default now());
