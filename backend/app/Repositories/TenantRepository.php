<?php

namespace App\Repositories;

use App\Models\TenantModel;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

final class TenantRepository
{
    public function paginate(TenantModel $model, array $filters, array $searchable, array $sortable): LengthAwarePaginator
    {
        $query = $model->newQuery();
        if (!empty($filters['search'])) {
            $term = '%'.$filters['search'].'%';
            $query->where(fn (Builder $builder) => collect($searchable)->each(fn (string $column) => $builder->orWhere($column, 'like', $term)));
        }
        foreach ($filters as $key => $value) if (in_array($key, $searchable, true) && $value !== '' && $key !== 'search') $query->where($key, $value);
        $sort = in_array($filters['sort'] ?? '', $sortable, true) ? $filters['sort'] : 'created_at';
        return $query->orderBy($sort, ($filters['direction'] ?? '') === 'asc' ? 'asc' : 'desc')->paginate(min(max((int) ($filters['per_page'] ?? 15), 1), 100));
    }
}
