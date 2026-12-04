create function public.save_readiness_prediction(payload jsonb) returns jsonb
language plpgsql security invoker set search_path=public as $$
declare
  owner_id uuid := (payload->>'student_id')::uuid;
  target_id uuid := (payload->>'company_id')::uuid;
  previous predictions%rowtype;
  new_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended(owner_id::text || target_id::text, 0));
  select * into previous from predictions where student_id=owner_id and company_id=target_id
    order by created_at desc,id desc limit 1;
  if previous.input_hash=payload->>'input_hash' and not (payload->>'force')::boolean then
    return jsonb_build_object('id',previous.id,'reused',true);
  end if;
  insert into predictions(student_id,company_id,score,label,probability,model_version,feature_snapshot,input_hash,factors,created_at)
    values(owner_id,target_id,(payload->>'score')::numeric,(payload->>'label')::prediction_label,
    (payload->>'probability')::numeric,payload->>'model_version',payload->'features',payload->>'input_hash',
    payload->'factors',clock_timestamp()) returning id into new_id;
  insert into prediction_gaps(prediction_id,gap_type,skill_id,label,importance,required_value,actual_value)
    select new_id,g.* from jsonb_to_recordset(payload->'gaps') as g(gap_type gap_type,skill_id uuid,
    label text,importance importance_level,required_value text,actual_value text);
  insert into roadmaps(prediction_id,student_id,explanation,roadmap,interview_tips,learning_priorities,source,model_name)
    select new_id,owner_id,r.* from jsonb_to_record(payload->'roadmap') as r(explanation text,roadmap jsonb,
    interview_tips jsonb,learning_priorities jsonb,source roadmap_source,model_name text);
  return jsonb_build_object('id',new_id,'reused',false);
end;
$$;
revoke all on function public.save_readiness_prediction(jsonb) from public,anon,authenticated;
grant execute on function public.save_readiness_prediction(jsonb) to service_role;
